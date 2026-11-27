"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page background: the golden (Fibonacci) spiral with its construction
 * squares, drawing itself forever. The view zooms steadily into the spiral's
 * eye; because the spiral is self-similar (every four squares it repeats at
 * φ⁴ the size) the zoom loops seamlessly. A pen draws each quarter-arc and its
 * square as they grow out of the centre.
 */

const PHI = (1 + Math.sqrt(5)) / 2;
const N = 46; // squares generated (inner ones are sub-pixel)

const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
const grad = (t: number, a: number) => {
  t = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  const f = (t - s0) / (s1 - s0);
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};

type Sq = { x: number; y: number; s: number; cx: number; cy: number; a0: number; a1: number };

// golden-rectangle subdivision: cut a square off the left, top, right, bottom in turn;
// each square holds one quarter-circle of the spiral
const build = () => {
  const out: Sq[] = [];
  let x = 0;
  let y = 0;
  let w = PHI;
  let h = 1;
  for (let i = 0; i < N; i++) {
    const d = i % 4;
    if (d === 0) {
      out.push({ x, y, s: h, cx: x + h, cy: y + h, a0: Math.PI, a1: Math.PI * 1.5 });
      x += h;
      w -= h;
    } else if (d === 1) {
      out.push({ x, y, s: w, cx: x, cy: y + w, a0: -Math.PI / 2, a1: 0 });
      y += w;
      h -= w;
    } else if (d === 2) {
      out.push({ x: x + w - h, y, s: h, cx: x + w - h, cy: y, a0: 0, a1: Math.PI / 2 });
      w -= h;
    } else {
      out.push({ x, y: y + h - w, s: w, cx: x + w, cy: y + h - w, a0: Math.PI / 2, a1: Math.PI });
      h -= w;
    }
  }
  // the spiral's eye: where the subdivision converges
  return { sq: out, ex: x + w / 2, ey: y + h / 2 };
};

export function SpiralBg() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { sq, ex, ey } = build();

    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let dark = document.documentElement.dataset.theme === "dark";

    // dither layer (one pixel per cell): a glow along the spiral plus a drifting
    // cloud around the eye, shown through an 8×8 Bayer dither under the lines
    const CELL = 3;
    const PAD = 80; // noise margin for the drift
    const glow = document.createElement("canvas");
    const gctx = glow.getContext("2d", { willReadFrequently: true })!;
    const out = document.createElement("canvas");
    const octx = out.getContext("2d")!;
    let img = octx.createImageData(1, 1);
    let DW = 0;
    let DH = 0;
    let noise = new Float32Array(0); // (DW+PAD) × (DH+PAD)
    let toneIdx = new Uint8Array(0); // colour ramp index per cell, by distance from the eye
    let fall = new Float32Array(0); // cloud falloff per cell
    let eyeX = 0;
    let eyeY = 0;

    const RAMP = Array.from({ length: 64 }, (_, i) => grad(i / 63, 1).match(/\d+/g)!.slice(0, 3).map(Number));

    const makeNoise = (w: number, h: number) => {
      const n = new Float32Array(w * h);
      const octaves: [number, number][] = [
        [26, 0.55],
        [12, 0.3],
        [6, 0.15],
      ];
      for (const [sp, amp] of octaves) {
        const gw = Math.ceil(w / sp) + 2;
        const gh = Math.ceil(h / sp) + 2;
        const lat = Float32Array.from({ length: gw * gh }, () => Math.random());
        for (let y = 0; y < h; y++) {
          const gy = y / sp;
          const y0 = Math.floor(gy);
          let fy = gy - y0;
          fy = fy * fy * (3 - 2 * fy);
          for (let x = 0; x < w; x++) {
            const gx = x / sp;
            const x0 = Math.floor(gx);
            let fx = gx - x0;
            fx = fx * fx * (3 - 2 * fx);
            const a = lat[y0 * gw + x0];
            const b = lat[y0 * gw + x0 + 1];
            const c = lat[(y0 + 1) * gw + x0];
            const d = lat[(y0 + 1) * gw + x0 + 1];
            n[y * w + x] += amp * (a + (b - a) * fx + (c - a + (d - c - (b - a)) * fx) * fy);
          }
        }
      }
      return n;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const wide = W > 820;
      eyeX = wide ? W * 0.66 : W * 0.5;
      eyeY = wide ? H * 0.52 : H * 0.42;
      DW = glow.width = out.width = Math.ceil(W / CELL);
      DH = glow.height = out.height = Math.ceil(H / CELL);
      img = octx.createImageData(DW, DH);
      noise = makeNoise(DW + PAD, DH + PAD);
      toneIdx = new Uint8Array(DW * DH);
      fall = new Float32Array(DW * DH);
      const diag = Math.hypot(W, H);
      const small = Math.log(Math.min(W, H) * 0.07);
      const big = Math.log(diag * 1.2);
      const R = Math.min(W, H) * 0.36;
      for (let y = 0; y < DH; y++)
        for (let x = 0; x < DW; x++) {
          const d = Math.hypot(x * CELL - eyeX, y * CELL - eyeY);
          // an arc at distance d from the eye has a size of roughly d
          const t = (Math.log(Math.max(1, d * 1.1)) - small) / (big - small);
          toneIdx[y * DW + x] = Math.round(Math.min(1, Math.max(0, t)) * 63);
          fall[y * DW + x] = Math.exp(-((d / R) ** 2));
        }
    };

    const BAYER = new Uint8Array(64);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        let v = 0;
        for (let bit = 0, w = 16; bit < 3; bit++, w >>= 2) {
          const xb = (x >> bit) & 1;
          const yb = (y >> bit) & 1;
          v += w * ((xb ^ yb) * 2 + yb);
        }
        BAYER[y * 8 + x] = Math.round((v / 64 + 1 / 128) * 255);
      }

    const SECS_PER_SQUARE = 2.4;

    const draw = (ms: number) => {
      const t = ms / 1000;
      const diag = Math.hypot(W, H);
      // base scale: square 0 is far bigger than the screen; grows by φ per square, loops every 4
      const S0 = diag * Math.pow(PHI, 3);
      const k = (t / SECS_PER_SQUARE) % 4;
      const scale = S0 * Math.pow(PHI, k);
      const s0 = Math.min(W, H) * 0.07; // arcs start drawing at this size…
      const s1 = s0 * PHI; // …and are complete one square later
      const big = Math.log(diag * 1.2);
      const small = Math.log(s0);

      // --- dither layer: glow along every drawn arc, wider for bigger arcs
      gctx.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
      gctx.globalCompositeOperation = "source-over";
      gctx.clearRect(0, 0, W, H);
      gctx.globalCompositeOperation = "lighter";
      gctx.lineCap = "round";
      for (let i = 0; i < N; i++) {
        const q = sq[i];
        const size = q.s * scale;
        if (size > diag * 2.2) continue;
        if (size < s0) break;
        const f = Math.min(1, (size - s0) / (s1 - s0));
        const end = q.a0 + (q.a1 - q.a0) * (1 - Math.pow(1 - f, 2));
        const cx = eyeX + (q.cx - ex) * scale;
        const cy = eyeY + (q.cy - ey) * scale;
        for (const [wf, a] of [
          [0.2, 0.07],
          [0.08, 0.14],
          [0.028, 0.24],
        ] as const) {
          gctx.lineWidth = Math.max(CELL * 2, size * wf);
          gctx.strokeStyle = `rgba(255,0,0,${a})`;
          gctx.beginPath();
          gctx.arc(cx, cy, size, q.a0, end);
          gctx.stroke();
        }
      }
      const src = gctx.getImageData(0, 0, DW, DH).data;
      const dst = img.data;
      const NW = DW + PAD;
      // the cloud drifts on a slow loop, so it never needs to wrap
      const offX = Math.round(PAD / 2 + Math.cos(t * 0.05) * (PAD / 2 - 2));
      const offY = Math.round(PAD / 2 + Math.sin(t * 0.07) * (PAD / 2 - 2));
      const gain = dark ? 1 : 0.85;
      for (let y = 0; y < DH; y++) {
        const by = (y & 7) * 8;
        const nrow = (y + offY) * NW + offX;
        for (let x = 0; x < DW; x++) {
          const o = y * DW + x;
          const g = (src[o * 4] * src[o * 4 + 3]) / 65025;
          const cloud = Math.max(0, noise[nrow + x] - 0.42) * 2.6 * fall[o];
          const d = Math.min(1, g + cloud) * 255 * gain;
          if (d > BAYER[by + (x & 7)]) {
            const c = RAMP[toneIdx[o]];
            dst[o * 4] = c[0];
            dst[o * 4 + 1] = c[1];
            dst[o * 4 + 2] = c[2];
            dst[o * 4 + 3] = 140;
          } else dst[o * 4 + 3] = 0;
        }
      }
      octx.putImageData(img, 0, 0);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(out, 0, 0, DW * CELL * dpr, DH * CELL * dpr);

      // --- clean lines on top
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      const sqStroke = dark ? "rgba(236,235,230,0.13)" : "rgba(23,24,27,0.12)";

      for (let i = 0; i < N; i++) {
        const q = sq[i];
        const size = q.s * scale;
        if (size > diag * 2.2) continue; // far outside the screen
        if (size < s0) break; // not drawn yet (all further squares are smaller)
        const f = Math.min(1, (size - s0) / (s1 - s0));
        const ease = 1 - Math.pow(1 - f, 2);
        const X = (px: number) => eyeX + (px - ex) * scale;
        const Y = (py: number) => eyeY + (py - ey) * scale;

        // construction square, fading in as its arc is drawn
        ctx.globalAlpha = ease;
        ctx.strokeStyle = sqStroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(X(q.x), Y(q.y), size, size);

        // the arc, coloured by its size on screen (small = blue, large = orange)
        const tone = (Math.log(size) - small) / (big - small);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad(tone, dark ? 0.75 : 0.85);
        ctx.lineWidth = 1.4;
        const end = q.a0 + (q.a1 - q.a0) * ease;
        ctx.beginPath();
        ctx.arc(X(q.cx), Y(q.cy), size, q.a0, end);
        ctx.stroke();

        // the pen
        if (f < 1) {
          const px = X(q.cx) + Math.cos(end) * size;
          const py = Y(q.cy) + Math.sin(end) * size;
          ctx.fillStyle = dark ? "#f5f4f0" : "#17181b";
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = grad(tone, 0.5);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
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
  }, []);

  return <canvas ref={ref} className="neural-bg" aria-hidden />;
}
