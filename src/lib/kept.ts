"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * The site's small memory. A picture fetched once stays at hand for as long as the visit lasts, so
 * going from page to page never loads it again, and each animation keeps its clock here, so it
 * carries on where it was instead of starting over.
 */
const pictures = new Map<string, HTMLImageElement>();

export function kept(src: string, quietly = false): HTMLImageElement {
  let img = pictures.get(src);
  if (!img) {
    img = new Image();
    if (quietly) img.fetchPriority = "low";
    img.onerror = () => pictures.delete(src); // another try next time
    img.src = src;
    pictures.set(src, img);
  }
  return img;
}

/** calls back once the picture is there: before the next paint if it already is */
export function whenReady(img: HTMLImageElement, then: () => void) {
  if (img.complete && img.naturalWidth) queueMicrotask(then);
  else img.addEventListener("load", then, { once: true });
}

const cuts = new Map<string, Promise<ImageBitmap[]>>();

/** a tall strip of frames cut into single pictures, once: drawing out of the whole strip each time is slow */
export function keptFrames(img: HTMLImageElement, cols: number, rows: number, count: number): Promise<ImageBitmap[]> {
  let frames = cuts.get(img.src);
  if (!frames) {
    frames = Promise.all(Array.from({ length: count }, (_, i) => createImageBitmap(img, 0, i * rows, cols, rows)));
    frames.catch(() => cuts.delete(img.src));
    cuts.set(img.src, frames);
  }
  return frames;
}

/** sets a style variable only when it changes: each change restyles everything under the element */
export function setVar(el: HTMLElement, name: string, value: string) {
  if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
}

const clocks = new Map<string, number>();

/** when an animation first began, the same every time it is asked */
export function began(name: string, head = 0): number {
  let t = clocks.get(name);
  if (t === undefined) clocks.set(name, (t = performance.now() - head));
  return t;
}

/** Tablets may take the graphics memory back while a tab is away: counts up when it returns, so the canvas is set up again. */
export function useRevived(ref: RefObject<HTMLCanvasElement | null>): number {
  const [times, setTimes] = useState(0);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const lost = (e: Event) => e.preventDefault(); // asks for it back
    const back = () => setTimes((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    };
  }, [ref]);
  return times;
}
