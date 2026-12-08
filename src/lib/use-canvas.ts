import { useEffect, useRef } from "react";

/** The cursor in the canvas's own pixels; `on` eases between 0 (away) and 1 (over it). */
export type Pointer = { x: number; y: number; on: number };
export type Frame = (t: number, dark: boolean, pointer: Pointer) => void;
/** Lays a drawing out for a canvas of w × h CSS pixels and returns its frame function. */
export type Setup = (ctx: CanvasRenderingContext2D, w: number, h: number) => Frame;

/**
 * Runs a canvas drawing: sharp on any screen, laid out again on resize, paused
 * off screen, repainted on a theme change. With reduced motion it paints one
 * settled frame (at `still` seconds) and stops.
 */
export function useCanvas(setup: Setup, still = 4) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame: Frame | null = null;
    let raf = 0;
    let start = 0;
    let dpr = 1;
    let w = 0;
    let h = 0;
    const pointer: Pointer = { x: 0, y: 0, on: 0 };
    let over = false;

    const paint = (t: number) => {
      if (!frame) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      pointer.on += ((over ? 1 : 0) - pointer.on) * 0.08;
      frame(t, document.documentElement.dataset.theme === "dark", pointer);
    };
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!start) start = ms;
      paint((ms - start) / 1000);
    };
    const layout = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      frame = setup(ctx, w, h);
      if (reduce) paint(still);
    };

    const onMove = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      over = e.pointerType === "mouse" && e.clientY > b.top && e.clientY < b.bottom;
      if (!over) return;
      pointer.x = e.clientX - b.left;
      pointer.y = e.clientY - b.top;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      raf = e.isIntersecting && !reduce ? requestAnimationFrame(loop) : 0;
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      if (reduce) paint(still);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    // drawings that set type need the web fonts
    let live = true;
    document.fonts.ready.then(() => {
      if (live) layout();
    });

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, [setup, still]);

  return ref;
}
