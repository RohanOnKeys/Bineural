"use client";

import { useEffect, useRef } from "react";
import { kept, whenReady } from "@/lib/kept";

const FAINT = 0.17; // how much white the dots hold where nothing is near

/**
 * The 404's brain folds as a still, barely there behind a section: white round dots, thinning to
 * nothing well before any words or portrait (`clear`). Drawn once, and again only when the size
 * changes. Data in /plates/folds-field.png, a pixel per dot: R its radius (scratchpad folds_field.py).
 */
export function FoldsStill({ clear }: { clear: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, home = canvas?.parentElement, c = canvas?.getContext("2d");
    if (!canvas || !home || !c) return;
    let dead = false, radii: Uint8ClampedArray | null = null, cols = 0, rows = 0;

    const draw = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!radii || !w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const near: number[][] = [];
      for (const el of home.querySelectorAll(clear)) {
        let q = el.getBoundingClientRect();
        if (!(el instanceof HTMLCanvasElement)) {
          const words = document.createRange(); // the words themselves, not the whole line they stand on
          words.selectNodeContents(el);
          q = words.getBoundingClientRect();
        }
        if (q.width) near.push([q.left - box.left, q.top - box.top, q.right - box.left, q.bottom - box.top]);
      }
      const pitch = Math.max(6, w / cols), reach = w < 768 ? 50 : 90, shades = 6;
      const paths = Array.from({ length: shades }, () => new Path2D());
      for (let y = 0; y * pitch < h; y++) {
        const turn = Math.floor(y / rows) % 2, row = turn ? rows - 1 - (y % rows) : y % rows; // below its end it is mirrored
        for (let x = 0; x * pitch < w; x++) {
          const r = (radii[(row * cols + (x % cols)) * 4] / 255) * 0.275 * pitch;
          if (r < 0.3) continue;
          const px = (x + 0.5) * pitch, py = (y + 0.5) * pitch;
          let far = 1e4;
          for (const [l, t, e, b] of near) far = Math.min(far, Math.hypot(Math.max(l - px, px - e, 0), Math.max(t - py, py - b, 0)));
          const shade = Math.min(shades, Math.floor(((far - 22) / reach) * shades));
          if (shade < 1) continue;
          const path = paths[shade - 1];
          path.moveTo(px + r, py);
          path.arc(px, py, r, 0, 7);
        }
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#ffffff";
      paths.forEach((path, i) => {
        c.globalAlpha = (FAINT * (i + 1)) / shades;
        c.fill(path);
      });
    };

    const data = kept("/plates/folds-field.png");
    whenReady(data, () => {
      const read = document.createElement("canvas"), x = read.getContext("2d", { willReadFrequently: true });
      if (dead || !x) return;
      cols = read.width = data.width;
      rows = read.height = data.height;
      x.drawImage(data, 0, 0);
      radii = x.getImageData(0, 0, cols, rows).data;
      draw();
    });
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    document.fonts.ready.then(() => !dead && draw());
    return () => {
      dead = true;
      ro.disconnect();
    };
  }, [clear]);

  return <canvas ref={ref} className="folds-still" aria-hidden />;
}
