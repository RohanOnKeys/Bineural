"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * The calibration loop as a series of bursts: threads fly out of the centre,
 * wildly, and many of them find the step that comes next.
 */

const STEPS: [label: string, angle: number][] = [
  ["Pick a clip", -Math.PI / 2],
  ["Update the adapter", Math.PI * 0.2],
  ["Score", Math.PI * 0.8],
];
const EVERY = 1.9; // seconds between bursts
const LIFE = 3.4;
const THREADS = 260;
const N = 46; // points per thread

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

type Thread = { p: Float32Array; tone: number; speed: number; width: number };

const setup: Setup = (ctx, w, h) => {
  const cx = w / 2;
  const cy = h * 0.53;
  const R = Math.min(w, h) * 0.4;
  const ends = STEPS.map(([, a]) => [cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
  const family = getComputedStyle(document.body).getPropertyValue("--font-serif") || "serif";
  const made = new Map<number, Thread[]>();

  const burst = (k: number) => {
    const have = made.get(k);
    if (have) return have;
    const r = rng(k * 7919 + 13);
    for (let i = 0; i < 5; i++) r();
    const [ex, ey] = ends[k % STEPS.length];
    const list = Array.from({ length: THREADS }, (_, i): Thread => {
      const aimed = i < THREADS * 0.24;
      const p = new Float32Array(N * 2);
      const step = ((aimed ? 1.3 : 0.35 + Math.pow(r(), 1.4) * 1.35) * R) / N;
      let a = r() * Math.PI * 2;
      let bend = (r() - 0.5) * 0.22;
      let x = cx;
      let y = cy;
      for (let j = 0; j < N; j++) {
        p[j * 2] = x;
        p[j * 2 + 1] = y;
        bend = bend * 0.88 + (r() - 0.5) * 0.3;
        a += bend;
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        if (aimed) {
          // drawn to its step, harder as it runs out of length
          const s = Math.pow((j + 1) / N, 4) * 0.4;
          x += (ex - x) * s;
          y += (ey - y) * s;
        }
      }
      return { p, tone: r(), speed: 0.75 + r() * 0.7, width: aimed ? 1.1 : 0.8 };
    });
    made.set(k, list);
    made.delete(k - 4);
    return list;
  };

  return (t, dark) => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const last = Math.floor(t / EVERY);
    for (let k = Math.max(0, last - 2); k <= last; k++) {
      const age = t - k * EVERY;
      if (age > LIFE) continue;
      const fade = 1 - Math.max(0, (age - 1) / (LIFE - 1));
      for (const th of burst(k)) {
        const head = (1 - Math.pow(1 - Math.min(1, (age * th.speed) / 1.5), 3)) * (N - 1);
        const from = Math.floor(Math.max(0, (age - 1.1) / (LIFE - 1.1)) * head);
        const to = Math.floor(head);
        if (to <= from) continue;
        ctx.beginPath();
        for (let j = from; j <= to; j++) ctx.lineTo(th.p[j * 2], th.p[j * 2 + 1]);
        ctx.strokeStyle = `rgba(${green(th.tone, dark)},${(fade * 0.75).toFixed(3)})`;
        ctx.lineWidth = th.width;
        ctx.stroke();
      }
    }

    const solid = `rgb(${dark ? green(1, true) : green(0.6, false)})`;
    const dot = (x: number, y: number, r: number) => {
      ctx.fillStyle = solid;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(cx, cy, 4 + 5 * Math.exp(-(t % EVERY) * 3));

    // the steps; the one this burst is for comes forward
    const style = getComputedStyle(document.documentElement);
    const ink = style.getPropertyValue("--ink");
    const paper = style.getPropertyValue("--paper");
    ctx.font = `${w < 460 ? 19 : 23}px ${family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    STEPS.forEach(([label], i) => {
      const [x, y] = ends[i];
      const on = last % STEPS.length === i;
      dot(x, y, on ? 5.5 : 3.5);
      const ly = i ? y + 28 : y - 26;
      ctx.lineWidth = 7;
      ctx.strokeStyle = paper;
      ctx.strokeText(label, x, ly);
      ctx.fillStyle = ink;
      ctx.globalAlpha = on ? 1 : 0.62;
      ctx.fillText(label, x, ly);
      ctx.globalAlpha = 1;
    });
  };
};

export function Blast() {
  const ref = useCanvas(setup, 2.9);
  return <canvas ref={ref} className="blast" aria-hidden />;
}
