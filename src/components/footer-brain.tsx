"use client";

import { useEffect, useRef } from "react";
import { keptJson } from "@/lib/kept";

/**
 * The footer's brain in ASCII, live: the same grid of characters and greens as the still picture
 * (footer-ascii.webp, which stays underneath until this starts), but the characters keep turning
 * over, mostly into numbers: a 0 becomes a 1, then a 3, a 4... Each keeps its green, and its new
 * character is about as heavy as the old, so the brain keeps its shape. And parts of it fire:
 * patches flare almost white-green and fade, mostly near the last one, so the activity wanders
 * across the brain. Grid from
 * /plates/footer-brain.json (scratchpad export from asc.py). Paused off screen; still for
 * reduced motion.
 */

type Grid = { cw: number; ch: number; cols: number; rows: number; colors: string[]; chars: string[]; tone: string[]; kind: string[] };

// what a character may turn into, by how much ink it carries
const POOLS: Record<string, string> = {
  l: ".:;'`-,~",
  m: "1723|/=+",
  h: "0456898$%",
  e: "",
};

export function FooterBrain() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let grid: Grid | null = null;
    let cells: { x: number; y: number; k: string; c: string; col: string; rgb: number[]; a: number; next: number }[] = [];
    let at: Int32Array = new Int32Array(0); // grid position to cell, -1 where empty
    type Burst = { cx: number; cy: number; r: number; t0: number };
    let bursts: Burst[] = [];
    let lit = new Set<number>();
    const FIRE = [0xff, 0xff, 0xff];
    let scale = 1, dpr = 1, raf = 0, visible = true, last = 0, dead = false;
    const font = () => {
      const plex = getComputedStyle(document.body).getPropertyValue("--font-plex-mono").trim();
      return `${14 * scale * dpr}px ${plex ? plex + ", " : ""}Consolas, ui-monospace, monospace`;
    };

    const drawCell = (i: number) => {
      const p = cells[i];
      const w = grid!.cw * scale * dpr, h = grid!.ch * scale * dpr;
      ctx.clearRect(p.x * w, p.y * h, w, h);
      ctx.fillStyle =
        p.a > 0.02 ? `rgb(${p.rgb.map((v, j) => Math.round(v + (FIRE[j] - v) * p.a)).join(",")})` : p.col;
      ctx.fillText(p.c, (p.x + 0.5) * w, (p.y + 0.55) * h);
    };
    const drawAll = () => {
      if (!grid) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = font();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < cells.length; i++) drawCell(i);
    };
    const size = () => {
      if (!grid) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.getBoundingClientRect().width;
      scale = w / (grid.cols * grid.cw);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(grid.rows * grid.ch * scale * dpr);
      drawAll();
    };

    // a burst: rises in a quarter second, holds, fades over a second
    const env = (dt: number) => (dt < 220 ? dt / 220 : dt < 650 ? 1 : Math.max(0, 1 - (dt - 650) / 1250) ** 1.3);
    const fire = (now: number) => {
      if (!grid) return;
      bursts = bursts.filter((b) => now - b.t0 < 1900);
      if (bursts.length < 11 && Math.random() < 0.5 && cells.length) {
        const prev = bursts[bursts.length - 1];
        let cx: number, cy: number;
        if (prev && Math.random() < 0.6) {
          cx = prev.cx + (Math.random() - 0.5) * 60;
          cy = prev.cy + (Math.random() - 0.5) * 16;
        } else {
          const c = cells[Math.floor(Math.random() * cells.length)];
          cx = c.x;
          cy = c.y;
        }
        bursts.push({ cx, cy, r: 10 + Math.random() * 15, t0: now });
      }
      const next = new Set<number>();
      for (const b of bursts) {
        const e = env(now - b.t0);
        const ry = b.r / 1.7;
        for (let y = Math.max(0, Math.floor(b.cy - ry * 2)); y <= Math.min(grid.rows - 1, Math.ceil(b.cy + ry * 2)); y++)
          for (let x = Math.max(0, Math.floor(b.cx - b.r * 2)); x <= Math.min(grid.cols - 1, Math.ceil(b.cx + b.r * 2)); x++) {
            const i = at[y * grid.cols + x];
            if (i < 0) continue;
            const dx = (x - b.cx) / b.r, dy = (y - b.cy) / ry;
            const a = Math.min(1, e * 1.5 * Math.exp(-(dx * dx + dy * dy)));
            if (a < 0.02) continue;
            if (!next.has(i)) {
              next.add(i);
              cells[i].a = 0;
            }
            cells[i].a = Math.max(cells[i].a, a);
          }
      }
      for (const i of lit) if (!next.has(i)) cells[i].a = 0;
      for (const i of new Set([...lit, ...next])) drawCell(i);
      lit = next;
    };

    const loop = (now: number) => {
      raf = 0;
      if (dead || !grid) return;
      if (now - last > 50) {
        // about twenty times a second, every character that is due turns over
        last = now;
        for (let i = 0; i < cells.length; i++) {
          const p = cells[i];
          if (now < p.next) continue;
          const pool = POOLS[p.k];
          if (pool) {
            let c = p.c;
            while (c === p.c && pool.length > 1) c = pool[Math.floor(Math.random() * pool.length)];
            p.c = c;
            drawCell(i);
          }
          p.next = now + 350 + Math.random() * 2200;
        }
        fire(now);
      }
      if (visible) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && !still && grid) raf = requestAnimationFrame(loop);
    };

    keptJson<Grid>("/plates/footer-brain.json")
      .then((g) => {
        if (dead) return;
        grid = g;
        const now = performance.now();
        cells = [];
        for (let y = 0; y < g.rows; y++)
          for (let x = 0; x < g.cols; x++) {
            const c = g.chars[y][x];
            if (!c || c === " ") continue;
            const col = g.colors[+g.tone[y][x]];
            const rgb = [1, 3, 5].map((j) => parseInt(col.slice(j, j + 2), 16));
            cells.push({ x, y, k: g.kind[y][x], c, col, rgb, a: 0, next: now + Math.random() * 2500 });
          }
        at = new Int32Array(g.cols * g.rows).fill(-1);
        cells.forEach((p, i) => (at[p.y * g.cols + p.x] = i));
        size();
        canvas.dataset.on = "1"; // the still picture underneath steps aside
        start();
      })
      .catch(() => {});

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="foot-live" aria-hidden />;
}
