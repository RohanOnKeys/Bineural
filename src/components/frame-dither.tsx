"use client";

import { useEffect, useRef } from "react";

/**
 * A dithered clip, very light: the frames come pre-dithered, one strip of two-colour pixels
 * (one pixel per dot, frames stacked top to bottom), and play back and forth on a canvas, each
 * pixel drawn as a square dot (with a hairline gap, or as plain pixels). Paused off screen; one still frame for
 * reduced motion.
 */
export function FrameDither({
  src,
  srcNarrow,
  frames,
  cols,
  rows,
  fps = 10,
  gap = true,
  ground,
  className,
  label,
}: {
  src: string;
  /** another strip of the same size and length for narrow screens (under 768px) */
  srcNarrow?: string;
  frames: number;
  cols: number;
  rows: number;
  fps?: number;
  gap?: boolean;
  ground: string;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = true, dead = false, last = 0, i = still ? Math.floor(frames / 2) : 0, dir = 1;
    const sheet = new Image();

    const draw = () => {
      const W = canvas.width, H = canvas.height;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, 0, i * rows, cols, rows, 0, 0, W, H);
      if (!gap) return; // plain pixels
      // hairline gaps between the dots, in the ground colour
      ctx.fillStyle = ground;
      const cw = W / cols, ch = H / rows, g = Math.max(1, Math.round(cw * 0.12));
      for (let x = 1; x <= cols; x++) ctx.fillRect(Math.round(x * cw) - g, 0, g, H);
      for (let y = 1; y <= rows; y++) ctx.fillRect(0, Math.round(y * ch) - g, W, g);
    };
    const loop = (now: number) => {
      raf = 0;
      if (dead) return;
      if (now - last >= 1000 / fps) {
        last = now;
        // back and forth through the sweep, so it never jumps
        if (i + dir < 0 || i + dir >= frames) dir = -dir;
        i += dir;
        draw();
      }
      if (visible) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && !still && sheet.complete && !dead) raf = requestAnimationFrame(loop);
    };
    sheet.onload = () => {
      if (dead) return;
      draw();
      start();
    };
    sheet.src = srcNarrow && window.matchMedia("(width < 768px)").matches ? srcNarrow : src;

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [src, srcNarrow, frames, cols, rows, fps, gap, ground]);

  // drawn at a fixed size and scaled by CSS like the pictures beside it
  return <canvas ref={ref} className={className} width={cols * 3} height={rows * 3} role="img" aria-label={label} />;
}
