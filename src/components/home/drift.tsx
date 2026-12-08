"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * A person's signal as a closed waveform. Copies of it wander off from where
 * they started, then a ripple from the centre draws them all back into line.
 */

const SPAN = 5.2;
const PULL = 1.1; // the last stretch of each cycle, when they come back
const COPIES = 26;
const STEPS = 220;

const setup: Setup = (ctx, w, h) => {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.37;

  const ring = (off: number, k: number, t: number) => {
    ctx.beginPath();
    for (let i = 0; i <= STEPS; i++) {
      const a = (i / STEPS) * Math.PI * 2;
      const own = Math.sin(a * 3 + 0.6) * 0.1 + Math.sin(a * 7 + 1.9) * 0.055 + Math.sin(a * 13) * 0.022;
      const stray =
        Math.sin(a * 2 + k * 1.7 + t * 0.35) * 0.2 +
        Math.sin(a * 5 - k * 2.3 + t * 0.5) * 0.1 +
        Math.sin(a * 9 + k * 4.1 - t * 0.4) * 0.05;
      const r = R * (1 + own + stray * off);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
  };

  return (t, dark) => {
    const at = t % SPAN;
    const out = Math.min(1, at / (SPAN - PULL));
    const back = Math.max(0, (at - (SPAN - PULL)) / PULL);
    const ease = 1 - Math.pow(1 - back, 4);
    const away = Math.pow(out, 1.3) * (1 - ease);
    ctx.lineJoin = "round";

    ctx.lineWidth = 1;
    for (let k = 0; k < COPIES; k++) {
      ctx.strokeStyle = `rgba(${green((k % 6) / 6, dark)},0.5)`;
      ring(away * (0.22 + (0.5 * ((k * 7) % COPIES)) / COPIES), k, t);
    }
    if (back > 0) {
      ctx.strokeStyle = `rgba(${green(0.6, dark)},${(1 - back).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.4 * ease, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgb(${dark ? green(1, true) : green(0.55, false)})`;
    ctx.lineWidth = 3;
    ring(0, 0, t);
  };
};

export function Drift() {
  const ref = useCanvas(setup, 2.6);
  return <canvas ref={ref} className="round-art" role="img" aria-label="Copies of a waveform drift out of line, then are drawn back together" />;
}
