"use client";

import { useEffect, useRef } from "react";

/**
 * The footer's brain in ASCII, live: the same grid of characters and greens as the still picture
 * (footer-ascii.webp, which stays underneath until this starts), but the characters keep turning
 * over, mostly into numbers: a 0 becomes a 1, then a 3, a 4... Each keeps its green, and its new
 * character is about as heavy as the old, so the brain keeps its shape. Grid from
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
    let cells: { x: number; y: number; k: string; c: string; col: string; next: number }[] = [];
    let scale = 1, dpr = 1, raf = 0, visible = true, last = 0, dead = false;
    const font = () => {
      const plex = getComputedStyle(document.body).getPropertyValue("--font-plex-mono").trim();
      return `${14 * scale * dpr}px ${plex ? plex + ", " : ""}Consolas, ui-monospace, monospace`;
    };

    const drawCell = (i: number) => {
      const p = cells[i];
      const w = grid!.cw * scale * dpr, h = grid!.ch * scale * dpr;
      ctx.clearRect(p.x * w, p.y * h, w, h);
      ctx.fillStyle = p.col;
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
      }
      if (visible) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && !still && grid) raf = requestAnimationFrame(loop);
    };

    fetch("/plates/footer-brain.json")
      .then((r) => r.json())
      .then((g: Grid) => {
        if (dead) return;
        grid = g;
        const now = performance.now();
        cells = [];
        for (let y = 0; y < g.rows; y++)
          for (let x = 0; x < g.cols; x++) {
            const c = g.chars[y][x];
            if (!c || c === " ") continue;
            cells.push({ x, y, k: g.kind[y][x], c, col: g.colors[+g.tone[y][x]], next: now + Math.random() * 2500 });
          }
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
