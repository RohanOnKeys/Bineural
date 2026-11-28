"use client";

import { useEffect, useRef } from "react";

/**
 * Research background: a dense topographic map. The terrain is layered noise
 * (many hills and valleys) that slowly flows and reshapes; it is drawn as
 * contour lines coloured by height in the logo gradient (blue valleys, orange
 * hilltops), thin at every interval and bold at every fifth (index contours),
 * like a surveyor's sheet.
 */

// logo gradient, valleys to hilltops
const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
const rgbAt = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  const f = (t - s0) / (s1 - s0);
  return c0.map((v, k) => Math.round(v + (c1[k] - v) * f)).join(",");
};

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

// contour interval and how many levels to cover
const L0 = 0.0;
const DL = 0.013;
const NLEV = 84;

export function ContourBg({ seed = 1 }: { seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = rng(seed * 7919);

    // value-noise lattice
    const SIZE = 256;
    const perm = new Uint8Array(SIZE * 2);
    const vals = new Float32Array(SIZE);
    for (let i = 0; i < SIZE; i++) {
      perm[i] = i;
      vals[i] = r();
    }
    for (let i = SIZE - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    for (let i = 0; i < SIZE; i++) perm[i + SIZE] = perm[i];
    const lat = (x: number, y: number) => vals[perm[(perm[x & 255] + y) & 511]];
    const noise = (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      let fx = x - xi;
      let fy = y - yi;
      fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const a = lat(xi, yi);
      const b = lat(xi + 1, yi);
      const c = lat(xi, yi + 1);
      const d = lat(xi + 1, yi + 1);
      return a + (b - a) * fx + (c - a + (d - c - (b - a)) * fx) * fy;
    };

    // octaves: scale (css px per noise unit), weight, drift direction
    const OCT: [number, number, number, number][] = [
      [560, 0.6, 0.9, 0.35],
      [270, 0.29, -0.6, 0.8],
      [140, 0.11, 0.4, -0.9],
    ];

    const STEP = 6; // grid spacing in css px
    let W = 0;
    let H = 0;
    let GX = 0;
    let GY = 0;
    let dpr = 1;
    let raf = 0;
    let field = new Float32Array(0);
    let dark = document.documentElement.dataset.theme === "dark";

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      GX = Math.ceil(W / STEP) + 1;
      GY = Math.ceil(H / STEP) + 1;
      field = new Float32Array(GX * GY);
    };

    const sample = (t: number) => {
      // each octave drifts its own way, so the land flows and reshapes
      for (let j = 0; j < GY; j++) {
        const y = j * STEP;
        for (let i = 0; i < GX; i++) {
          const x = i * STEP;
          let v = 0;
          for (const [sc, w, dx, dy] of OCT) {
            const sp = 10 / sc;
            v += w * noise(x / sc + t * dx * sp + 17, y / sc + t * dy * sp + 31);
          }
          field[j * GX + i] = v;
        }
      }
    };

    // marching squares for every level in one pass
    const contours = () => {
      const paths = Array.from({ length: NLEV }, () => new Path2D());
      for (let j = 0; j < GY - 1; j++) {
        for (let i = 0; i < GX - 1; i++) {
          const a = field[j * GX + i];
          const b = field[j * GX + i + 1];
          const c = field[(j + 1) * GX + i + 1];
          const d = field[(j + 1) * GX + i];
          const lo = Math.min(a, b, c, d);
          const hi = Math.max(a, b, c, d);
          const k0 = Math.max(0, Math.ceil((lo - L0) / DL));
          const k1 = Math.min(NLEV - 1, Math.floor((hi - L0) / DL));
          if (k1 < k0) continue;
          const x = i * STEP;
          const y = j * STEP;
          for (let k = k0; k <= k1; k++) {
            const lv = L0 + k * DL;
            const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const P = paths[k];
            const tx = x + ((lv - a) / (b - a)) * STEP;
            const ry = y + ((lv - b) / (c - b)) * STEP;
            const bx = x + ((lv - d) / (c - d)) * STEP;
            const ly = y + ((lv - a) / (d - a)) * STEP;
            const xr = x + STEP;
            const yb = y + STEP;
            switch (idx) {
              case 1: case 14: P.moveTo(x, ly); P.lineTo(bx, yb); break;
              case 2: case 13: P.moveTo(bx, yb); P.lineTo(xr, ry); break;
              case 3: case 12: P.moveTo(x, ly); P.lineTo(xr, ry); break;
              case 4: case 11: P.moveTo(tx, y); P.lineTo(xr, ry); break;
              case 6: case 9: P.moveTo(tx, y); P.lineTo(bx, yb); break;
              case 7: case 8: P.moveTo(x, ly); P.lineTo(tx, y); break;
              case 5: P.moveTo(x, ly); P.lineTo(tx, y); P.moveTo(bx, yb); P.lineTo(xr, ry); break;
              case 10: P.moveTo(tx, y); P.lineTo(xr, ry); P.moveTo(x, ly); P.lineTo(bx, yb); break;
            }
          }
        }
      }
      return paths;
    };

    const draw = (ms: number) => {
      const t = reduce ? 0 : ms / 1000;
      sample(t);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const paths = contours();
      for (let k = 0; k < NLEV; k++) {
        const index = k % 5 === 0;
        ctx.lineWidth = index ? 2.4 : 0.7;
        // the terrain mostly sits between 0.2 and 0.8; spread the gradient over that
        const col = rgbAt((L0 + k * DL - 0.22) / 0.56);
        ctx.strokeStyle = `rgba(${col},${index ? (dark ? 0.95 : 0.9) : dark ? 0.55 : 0.5})`;
        ctx.stroke(paths[k]);
      }
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      draw(ms);
    };

    const themeObs = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      if (reduce) draw(0);
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onResize = () => {
      resize();
      if (reduce) draw(0);
    };
    window.addEventListener("resize", onResize);
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduce) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);

    resize();
    if (reduce) draw(0);
    else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      themeObs.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [seed]);

  return <canvas ref={ref} className="neural-bg" aria-hidden />;
}
