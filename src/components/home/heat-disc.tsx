"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * A head seen from above, as a circular dot matrix: rings of dots whose size and
 * shade show how strongly that part of the scalp answers. Every few seconds the
 * map turns into another person's, spreading out from the centre.
 */

type Person = [x: number, y: number, width: number, strength: number][];

// each person's bumps of activity, on a unit disc
const PEOPLE: Person[] = [
  [[-0.52, 0.02, 0.3, 1], [0.38, -0.36, 0.24, 0.65], [0.2, 0.55, 0.3, 0.45]],
  [[-0.3, -0.42, 0.28, 0.75], [0.55, 0.12, 0.32, 1], [-0.45, 0.5, 0.22, 0.5]],
  [[0, 0.1, 0.34, 0.9], [-0.62, -0.2, 0.22, 0.7], [0.6, -0.28, 0.24, 0.6]],
  [[-0.48, 0.34, 0.34, 1], [0.12, -0.6, 0.26, 0.8], [0.56, 0.42, 0.22, 0.55]],
  [[0.46, -0.1, 0.26, 0.85], [-0.14, 0.6, 0.3, 0.9], [-0.5, -0.46, 0.24, 0.6]],
];
const HOLD = 3.6;
const TURN = 1.8;

const heat = (p: Person, x: number, y: number, t: number) => {
  let v = 0;
  for (let i = 0; i < p.length; i++) {
    const [bx, by, s, a] = p[i];
    const dx = x - bx - Math.sin(t * 0.7 + i * 2.1) * 0.06;
    const dy = y - by - Math.cos(t * 0.6 + i * 1.7) * 0.06;
    v += a * (0.9 + 0.1 * Math.sin(t * 1.9 + i * 2.6)) * Math.exp(-(dx * dx + dy * dy) / (1.24 * s * s));
  }
  return Math.min(1, v);
};

const setup: Setup = (ctx, w, h) => {
  const R = Math.min(w, h) * 0.455;
  const cx = w / 2;
  const cy = h / 2 + R * 0.045;
  const rings = Math.round(Math.min(25, Math.max(16, R / 10.5)));
  const gap = R / (rings + 0.9);
  const dots: [number, number, number][] = [[0, 0, 0]];
  for (let j = 1; j <= rings; j++) {
    const r = j / (rings + 0.9);
    for (let i = 0; i < j * 6; i++) {
      const a = (i / (j * 6)) * Math.PI * 2;
      dots.push([Math.cos(a) * r, Math.sin(a) * r, r]);
    }
  }

  return (t, dark) => {
    const at = t % (HOLD + TURN);
    const k = Math.floor(t / (HOLD + TURN));
    const now = PEOPLE[k % PEOPLE.length];
    const next = PEOPLE[(k + 1) % PEOPLE.length];

    // head outline with the nose, as scalp maps are drawn
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${green(0.5, dark)},0.6)`;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.moveTo(cx - R * 0.09, cy - R * 0.996);
    ctx.lineTo(cx, cy - R * 1.085);
    ctx.lineTo(cx + R * 0.09, cy - R * 0.996);
    ctx.stroke();

    for (const [x, y, r] of dots) {
      const f = Math.min(1, Math.max(0, (at - HOLD - r * TURN * 0.6) / (TURN * 0.4)));
      const e = f * f * (3 - 2 * f);
      const v = heat(now, x, y, t) * (1 - e) + (e ? heat(next, x, y, t) * e : 0);
      ctx.fillStyle = `rgba(${green(dark ? 0.1 + v * 0.95 : 0.05 + v * 0.8, dark)},${(0.3 + Math.min(1, v * 1.6) * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + x * R, cy + y * R, gap * (0.11 + 0.35 * v), 0, Math.PI * 2);
      ctx.fill();
    }
  };
};

export function HeatDisc() {
  const ref = useCanvas(setup, 2);
  return (
    <canvas
      ref={ref}
      className="heat-disc"
      role="img"
      aria-label="A dot-matrix map of a head from above, changing from person to person"
    />
  );
}
