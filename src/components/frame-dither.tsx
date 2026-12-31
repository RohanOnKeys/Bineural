"use client";

import { useEffect, useRef } from "react";
import { kept, keptFrames, whenReady } from "@/lib/kept";

// the frame each clip had reached, and which way it was going: back on the page, it plays on from there
const reached = new Map<string, [number, number]>();

/**
 * A dithered clip, very light: the frames come pre-dithered, one strip of two-colour pixels
 * (one pixel per dot, frames stacked top to bottom), and play back and forth on a canvas, each
 * pixel drawn as a square dot (with a hairline gap, or as plain pixels). Paused off screen; one still frame for
 * reduced motion.
 */
export function FrameDither({
  src,
  narrow,
  frames: framesWide,
  cols: colsWide,
  rows: rowsWide,
  fps = 10,
  gap = true,
  ground,
  className,
  label,
}: {
  src: string;
  /** another strip for narrow screens (under 768px), with its own size and length */
  narrow?: { src: string; frames: number; cols: number; rows: number };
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
    // the narrow strip on phones, the wide one elsewhere; the canvas takes the chosen strip's shape
    const n = narrow && window.matchMedia("(width < 768px)").matches ? narrow : null;
    const frames = n ? n.frames : framesWide, cols = n ? n.cols : colsWide, rows = n ? n.rows : rowsWide;
    const fine = gap ? 3 : 1; // plain pixels need no more than one each: the page scales them up
    canvas.width = cols * fine;
    canvas.height = rows * fine;
    let raf = 0, visible = true, dead = false, last = 0;
    const file = n ? n.src : src, sheet = kept(file);
    let cut: ImageBitmap[] | null = null;
    let [i, dir] = still ? [Math.floor(frames / 2), 1] : (reached.get(file) ?? [0, 1]);

    const draw = () => {
      const W = canvas.width, H = canvas.height;
      if (!cut) return;
      // the strips were made as dots: softened back into smooth tone (the owner wants no dither)
      ctx.imageSmoothingEnabled = true;
      ctx.filter = gap ? "none" : "blur(0.9px)";
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(cut[i], 0, 0, W, H);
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
      if (!raf && !still && cut && !dead) raf = requestAnimationFrame(loop);
    };
    const onSheet = () => {
      keptFrames(sheet, cols, rows, frames)
        .then((all) => {
          if (dead) return;
          cut = all;
          draw();
          canvas.dataset.on = "1"; // from here it covers the still picture underneath, all of it
          start();
        })
        .catch(() => {}); // the still picture stays
    };
    whenReady(sheet, onSheet);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      reached.set(file, [i, dir]);
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [src, narrow, framesWide, colsWide, rowsWide, fps, gap, ground]);

  // drawn at a fixed size and scaled by CSS like the pictures beside it
  return <canvas ref={ref} className={className} width={colsWide} height={rowsWide} role="img" aria-label={label} />;
}
