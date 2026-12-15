"use client";

import { useEffect, useRef } from "react";

const COL = 7; // px between columns
const SIZE = 6.5; // px, the digits' type size

/** A steady pseudo-random number in 0..1 for a pair of whole numbers. */
function rand(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Tiny 0s and 1s raining inside whatever text is selected; the green itself is ::selection in
 * globals.css. One canvas over the window, clipped to the selected lines and blended with
 * `lighten`, so the digits pass behind the white letters. It only runs while something is
 * selected, and the digits hold still for reduced motion.
 */
export function SelectionRain() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let ranges: Range[] = [];
    let raf = 0;
    let last = 0;

    // one range per selected piece of text: a range over whole elements would give their boxes instead
    const collect = () => {
      ranges = [];
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed) return;
      for (let i = 0; i < sel.rangeCount; i++) {
        const r = sel.getRangeAt(i);
        const root = r.commonAncestorContainer;
        const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n: Node | null = root.nodeType === Node.TEXT_NODE ? root : walk.nextNode();
        for (; n; n = walk.nextNode()) {
          if (!r.intersectsNode(n) || !n.nodeValue?.trim()) continue;
          if (n.parentElement?.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) continue;
          const piece = document.createRange();
          piece.setStart(n, n === r.startContainer ? r.startOffset : 0);
          piece.setEnd(n, n === r.endContainer ? r.endOffset : n.nodeValue.length);
          if (!piece.collapsed) ranges.push(piece);
        }
      }
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 30) return;
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const rects = ranges
        .flatMap((r) => Array.from(r.getClientRects()))
        .filter((r) => r.width > 1 && r.bottom > 0 && r.top < h && r.right > 0 && r.left < w);
      if (!rects.length) return;

      ctx.save();
      ctx.beginPath();
      for (const r of rects) ctx.rect(r.left, r.top, r.width, r.height);
      ctx.clip();
      ctx.font = `${SIZE}px ${getComputedStyle(document.body).getPropertyValue("--font-plex-mono") || "monospace"}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // the rain belongs to the page, so it scrolls with the words and runs on from line to line
      const t = still.matches ? 0 : now / 1000;
      const sy = window.scrollY;
      const done = new Set<string>();
      for (const r of rects) {
        for (let c = Math.floor(r.left / COL); c <= Math.ceil(r.right / COL); c++) {
          const gap = 11 + rand(c, 1) * 9;
          const fall = t * (14 + rand(c, 2) * 22) + rand(c, 3) * 100;
          const from = Math.floor((r.top + sy - fall - SIZE) / gap);
          const to = Math.ceil((r.bottom + sy - fall + SIZE) / gap);
          for (let k = from; k <= to; k++) {
            const key = `${c},${k}`;
            if (done.has(key)) continue;
            done.add(key);
            const tone = rand(c, k);
            ctx.fillStyle = tone > 0.6 ? "#ffffff" : "#d5ddd7";
            ctx.globalAlpha = 0.35 + 0.5 * rand(k, c);
            const digit = rand(c + Math.floor(t * 1.5 + tone * 9), k) > 0.5 ? "1" : "0";
            ctx.fillText(digit, c * COL + COL / 2, k * gap + fall - sy);
          }
        }
      }
      ctx.restore();
    };

    const onSelect = () => {
      collect();
      const on = ranges.length > 0;
      canvas.style.display = on ? "block" : "none";
      if (on && !raf) raf = requestAnimationFrame(draw);
      if (!on) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener("selectionchange", onSelect);
    return () => {
      document.removeEventListener("selectionchange", onSelect);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="selection-rain" aria-hidden="true" />;
}
