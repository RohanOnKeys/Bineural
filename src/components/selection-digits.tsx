"use client";

import { useEffect, useRef } from "react";

const SIZE = 6.5; // px, the digits' type size
const ROW = 8; // px from row to row

// every row is the same unbroken line, so the digits stand in columns too
const LINE = "1010001000";

/** How visible an element is with everything it sits in: text fades as its section leaves. */
function shown(el: Element | null): number {
  let o = 1;
  for (; el && o > 0.3; el = el.parentElement) o *= Number(getComputedStyle(el).opacity);
  return o;
}

type Piece = { range: Range; light: boolean; space: number };

/**
 * Long, still rows of tiny 0s and 1s filling whatever text is selected, from edge to edge: the
 * only sign of the selection, which has no colour of its own (::selection in globals.css). Two canvases over the window, clipped to
 * the selected lines: sage digits for dark text, blended with `darken`, and white ones for white
 * text, with `lighten`, so in both the digits sit behind the letters. Drawn only when the selection
 * or the scroll changes.
 */
export function SelectionDigits() {
  const onLight = useRef<HTMLCanvasElement>(null);
  const onDark = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let pieces: Piece[] = [];
    let raf = 0;
    const ruler = document.createElement("canvas").getContext("2d");

    // one range per selected piece of text: a range over whole elements would give their boxes instead
    const collect = () => {
      pieces = [];
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed) return;
      for (let i = 0; i < sel.rangeCount; i++) {
        const r = sel.getRangeAt(i);
        const root = r.commonAncestorContainer;
        const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n: Node | null = root.nodeType === Node.TEXT_NODE ? root : walk.nextNode();
        for (; n; n = walk.nextNode()) {
          const el = n.parentElement;
          if (!el || !n.nodeValue || !r.intersectsNode(n) || el.closest(".strip")) continue; // the ribbon rolls on
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none") continue;
          const range = document.createRange();
          range.setStart(n, n === r.startContainer ? r.startOffset : 0);
          range.setEnd(n, n === r.endContainer ? r.endOffset : n.nodeValue.length);
          if (range.collapsed) continue;
          const [red, green, blue] = (cs.color.match(/[\d.]+/g) ?? ["0", "0", "0"]).map(Number);
          if (ruler) ruler.font = `${cs.fontSize} ${cs.fontFamily}`;
          const space = (ruler?.measureText(" ").width ?? 0) + (parseFloat(cs.letterSpacing) || 0);
          pieces.push({ range, light: (red + green + blue) / 3 > 140, space });
        }
      }
    };

    const paint = (canvas: HTMLCanvasElement | null, light: boolean) => {
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const mine = pieces.filter((p) => p.light === light);
      canvas.style.display = mine.length ? "block" : "none";
      if (!mine.length) return;
      const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mono = getComputedStyle(document.body).getPropertyValue("--font-plex-mono").trim();
      ctx.font = `${SIZE}px ${mono ? `${mono}, ` : ""}monospace`;
      ctx.textBaseline = "middle";
      ctx.fillStyle = light ? "rgb(255 255 255 / 0.6)" : "rgb(111 143 121 / 0.8)";
      const step = ctx.measureText("0").width, sy = window.scrollY;

      // the rows belong to the page, so they stay put as it scrolls and run on from word to word
      const rows = new Map<number, [number, number]>();
      ctx.beginPath();
      const boxes = mine.flatMap(({ range, space }) => {
        const all = [...range.getClientRects()].filter((q) => q.width > 0.5);
        const there = all.some((q) => q.bottom > 0 && q.top < h) && shown(range.startContainer.parentElement) >= 0.3;
        return all.map(({ left, right, top, bottom }) => ({ left, right, top, bottom, space, there }));
      });
      boxes.forEach((q, i) => {
        // where a selected line ends, the selection runs on by a space
        const after = boxes[i + 1];
        if (after && (Math.abs(after.top - q.top) > 2 || after.left < q.left)) q.right += q.space;
      });
      for (const q of boxes) {
        if (q.there && q.bottom > 0 && q.top < h) {
          ctx.rect(q.left, q.top, q.right - q.left, q.bottom - q.top);
          for (let y = Math.ceil((q.top + sy) / ROW - 0.15); (y + 1) * ROW <= q.bottom + sy + 1.2; y++) {
            const was = rows.get(y);
            rows.set(y, [Math.min(was?.[0] ?? q.left, q.left), Math.max(was?.[1] ?? q.right, q.right)]);
          }
        }
      }
      ctx.clip();
      for (const [y, [from, to]] of rows) {
        const c0 = Math.floor(from / step), c1 = Math.ceil(to / step);
        let line = "";
        for (let c = c0; c <= c1; c++) line += LINE[((c % LINE.length) + LINE.length) % LINE.length];
        ctx.fillText(line, c0 * step, (y + 0.5) * ROW - sy);
      }
    };
    const draw = () => {
      raf = 0;
      paint(onLight.current, false);
      paint(onDark.current, true);
    };
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onSelect = () => {
      collect();
      soon();
    };
    const onMove = () => {
      if (pieces.length) soon();
    };
    document.addEventListener("selectionchange", onSelect);
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("selectionchange", onSelect);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <canvas ref={onLight} className="selection-digits" aria-hidden="true" />
      <canvas ref={onDark} className="selection-digits selection-digits--dark" aria-hidden="true" />
    </>
  );
}
