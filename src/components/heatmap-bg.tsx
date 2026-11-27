"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page background: a 3D heatmap of neural activity, like the surface an
 * electrode array records. Bursts of activity rise, drift and fade across the
 * grid while the surface turns slowly. Low activity is blue, high is orange
 * (the logo gradient). Drawn back to front with a light grid between cells.
 */

const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
// precomputed colour ramp
const RAMP = Array.from({ length: 64 }, (_, i) => {
  const t = i / 63;
  let k = 1;
  while (k < STOPS.length - 1 && STOPS[k][0] < t) k++;
  const [s0, c0] = STOPS[k - 1];
  const [s1, c1] = STOPS[k];
  const f = (t - s0) / (s1 - s0);
  return c0.map((v, j) => Math.round(v + (c1[j] - v) * f));
});

// 8×8 Bayer thresholds (0..255), same matrix as the brain plate
const BAYER = (() => {
  const m = new Uint8Array(64);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      let v = 0;
      for (let bit = 0, w = 16; bit < 3; bit++, w >>= 2) {
        const xb = (x >> bit) & 1;
        const yb = (y >> bit) & 1;
        v += w * ((xb ^ yb) * 2 + yb);
      }
      m[y * 8 + x] = Math.round((v / 64 + 1 / 128) * 255);
    }
  return m;
})();

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export function HeatmapBg({ seed = 1 }: { seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = rng(seed * 7919);

    const NX = 72;
    const NZ = 56;
    const hgt = new Float32Array((NX + 1) * (NZ + 1));
    const px = new Float32Array((NX + 1) * (NZ + 1));
    const py = new Float32Array((NX + 1) * (NZ + 1));
    const pd = new Float32Array((NX + 1) * (NZ + 1));
    const order = Array.from({ length: NX * NZ }, (_, i) => i);
    const depth = new Float32Array(NX * NZ);

    // activity sources: each drifts on its own slow orbit and pulses
    const sources = Array.from({ length: 12 }, () => ({
      cx: (r() - 0.5) * 2.4,
      cz: (r() - 0.5) * 1.8,
      rx: 0.15 + r() * 0.35,
      rz: 0.1 + r() * 0.25,
      w: 0.08 + r() * 0.12,
      sp: 0.08 + r() * 0.12,
      ph: r() * 6.28,
      pulse: 0.25 + r() * 0.35,
    }));

    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let dark = document.documentElement.dataset.theme === "dark";

    // the surface is drawn into a low-res buffer (one pixel per dither cell),
    // then shown through an 8×8 Bayer dither, like the brain plate
    const CELL = 3;
    const low = document.createElement("canvas");
    const lctx = low.getContext("2d", { willReadFrequently: true })!;
    const out = document.createElement("canvas");
    const octx = out.getContext("2d")!;
    let img = octx.createImageData(1, 1);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      low.width = out.width = Math.ceil(W / CELL);
      low.height = out.height = Math.ceil(H / CELL);
      img = octx.createImageData(out.width, out.height);
    };

    const field = (t: number) => {
      for (let j = 0; j <= NZ; j++) {
        const z = (j / NZ - 0.5) * 3.2;
        for (let i = 0; i <= NX; i++) {
          const x = (i / NX - 0.5) * 4;
          let v = 0.06 * Math.sin(x * 5 + t * 0.6) * Math.cos(z * 4 - t * 0.4);
          for (const s of sources) {
            const sx = s.cx + Math.cos(t * s.sp + s.ph) * s.rx;
            const sz = s.cz + Math.sin(t * s.sp * 1.3 + s.ph) * s.rz;
            const amp = 0.55 + 0.45 * Math.sin(t * s.pulse + s.ph * 2);
            const d2 = (x - sx) ** 2 + (z - sz) ** 2;
            v += amp * Math.exp(-d2 / (2 * s.w * s.w));
          }
          hgt[j * (NX + 1) + i] = Math.min(1, Math.max(0, v));
        }
      }
    };

    const draw = (ms: number) => {
      const t = ms / 1000;
      field(t);

      // camera: slow turn around the vertical axis, fixed tilt
      const yaw = -0.6 + Math.sin(t * 0.05) * 0.35;
      const pitch = 0.82;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      // the surface is far larger than the screen, so its edges never come into view
      const scale = Math.max(W * 0.42, H * 0.7);
      const ox = W * 0.5;
      const oy = H * 0.5;
      const dist = 3.2;

      for (let j = 0; j <= NZ; j++) {
        const z = (j / NZ - 0.5) * 3.2;
        for (let i = 0; i <= NX; i++) {
          const k = j * (NX + 1) + i;
          const x = (i / NX - 0.5) * 4;
          const y = hgt[k] * 0.42;
          // rotate (yaw), then tilt (pitch)
          const xr = x * cy - z * sy;
          const zr = x * sy + z * cy;
          const yr = y * cp - zr * sp;
          const zz = y * sp + zr * cp;
          const persp = dist / (dist + zz);
          px[k] = ox + xr * scale * persp;
          py[k] = oy - yr * scale * persp;
          pd[k] = zz;
        }
      }
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * (NX + 1) + i;
          depth[j * NX + i] = pd[k] + pd[k + 1] + pd[k + NX + 1] + pd[k + NX + 2];
        }
      order.sort((a, b) => depth[b] - depth[a]); // far first

      // 1. draw the surface into the low-res buffer: red = height (0..1),
      //    green = light (faces turned to the viewer are brighter)
      lctx.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
      lctx.clearRect(0, 0, W, H);
      lctx.lineWidth = CELL * 0.8;
      for (const c of order) {
        const j = Math.floor(c / NX);
        const i = c - j * NX;
        const k = j * (NX + 1) + i;
        const hAvg = Math.min(1, (hgt[k] + hgt[k + 1] + hgt[k + NX + 1] + hgt[k + NX + 2]) / 4);
        // slope toward the camera brightens a face, away darkens it
        const slope = hgt[k + NX + 1] + hgt[k + NX + 2] - hgt[k] - hgt[k + 1];
        const light = Math.min(1, Math.max(0, 0.55 + slope * 1.6));
        const style = `rgb(${Math.round(hAvg * 255)},${Math.round(light * 255)},0)`;
        lctx.fillStyle = style;
        lctx.strokeStyle = style; // seals the seams between cells
        lctx.beginPath();
        lctx.moveTo(px[k], py[k]);
        lctx.lineTo(px[k + 1], py[k + 1]);
        lctx.lineTo(px[k + NX + 2], py[k + NX + 2]);
        lctx.lineTo(px[k + NX + 1], py[k + NX + 1]);
        lctx.closePath();
        lctx.fill();
        lctx.stroke();
      }

      // 2. dither: density from height and light, colour from height
      const src = lctx.getImageData(0, 0, low.width, low.height).data;
      const dst = img.data;
      const LW = low.width;
      const fade = dark ? 1 : 0.9;
      const bg = dark ? [15, 16, 18] : [242, 241, 237]; // the page colour (--paper)
      for (let y = 0; y < low.height; y++) {
        const by = (y & 7) * 8;
        for (let x = 0; x < LW; x++) {
          const o = (y * LW + x) * 4;
          if (src[o + 3] < 128) {
            dst[o + 3] = 0;
            continue;
          }
          const h = src[o] / 255;
          const l = src[o + 1] / 255;
          // the flat floor is sparse dots; activity peaks fill in
          const dens = (0.018 + 0.982 * Math.pow(h, 0.9)) * (0.45 + 0.75 * l) * fade;
          if (dens * 255 > BAYER[by + (x & 7)]) {
            // low activity takes the screen colour; activity rises through the warm end of the logo gradient
            const col = RAMP[Math.round(32 + h * 31)];
            const m = Math.min(1, Math.pow(h * 1.6, 1.4));
            dst[o] = bg[0] + (col[0] - bg[0]) * m;
            dst[o + 1] = bg[1] + (col[1] - bg[1]) * m;
            dst[o + 2] = bg[2] + (col[2] - bg[2]) * m;
            dst[o + 3] = 255;
          } else dst[o + 3] = 0;
        }
      }
      octx.putImageData(img, 0, 0);

      // 3. scale up crisply
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(out, 0, 0, out.width * CELL * dpr, out.height * CELL * dpr);
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      draw(ms);
    };

    const themeObs = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      if (reduce) draw(4000);
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onResize = () => {
      resize();
      if (reduce) draw(4000);
    };
    window.addEventListener("resize", onResize);
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduce) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);

    resize();
    if (reduce) draw(4000);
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
