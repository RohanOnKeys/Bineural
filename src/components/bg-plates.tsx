"use client";

import { useEffect, useRef, useState } from "react";
import { DitherPlate } from "@/components/dither-plate";

/**
 * Background plates: public-domain organ plates from Gray's Anatomy (1918),
 * shown through the same dither as the main plate. They fill the empty space
 * around the content; every so often one fades out and another from the page's
 * set scans in elsewhere. Each page has its own set and an image is never on
 * screen twice. The landing page has none.
 */

export type Scene = "research" | "about" | "contact";
type Item = { src: string; w: number; h: number };

const bg = (name: string, w: number, h: number): Item => ({ src: `/plates/bg/${name}.png`, w, h });

const SETS: Record<Scene, Item[]> = {
  research: [bg("lungs", 616, 561), bg("stomach", 491, 449), bg("liver", 529, 359), bg("kidney", 417, 700)],
  about: [bg("pelvis", 720, 584), bg("ear", 284, 443), bg("knee", 269, 574), bg("hand", 449, 720), bg("foot", 231, 720)],
  contact: [bg("eye", 288, 341), bg("lung", 300, 504), bg("humerus", 267, 720), bg("trachea", 450, 600)],
};

const AVOID = ".bar, .stage-text, .stage-art, .run, .facts, .strip";

type Slot = { key: number; item: Item; x: number; y: number; w: number; h: number; on: boolean };
type Rect = { x: number; y: number; w: number; h: number };

const overlaps = (a: Rect, b: Rect, m = 0) =>
  a.x - m < b.x + b.w && a.x + a.w + m > b.x && a.y - m < b.y + b.h && a.y + a.h + m > b.y;

export function BgPlates({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const host = ref.current;
    const root = host?.parentElement;
    if (!host || !root) return;
    const set = SETS[scene];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let key = 1;
    let current: Slot[] = [];
    const timers: number[] = [];

    const avoidRects = (): Rect[] => {
      const rb = root.getBoundingClientRect();
      return Array.from(root.querySelectorAll<HTMLElement>(AVOID)).map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left - rb.left, y: b.top - rb.top, w: b.width, h: b.height };
      });
    };

    const size = (it: Item) => {
      const aspect = it.w / it.h;
      const h = Math.min(260, Math.max(150, window.innerHeight * 0.3));
      return { w: h * aspect, h };
    };

    const place = (it: Item, others: Slot[]): Slot | null => {
      const avoid = avoidRects();
      const W = root.clientWidth;
      const H = Math.max(root.scrollHeight, window.innerHeight);
      const s = size(it);
      for (let i = 0; i < 80; i++) {
        const x = 12 + Math.random() * Math.max(0, W - s.w - 24);
        const y = 76 + Math.random() * Math.max(0, H - s.h - 100);
        const r = { x, y, ...s };
        if (avoid.some((a) => overlaps(r, a, 24))) continue;
        if (others.some((o) => overlaps(r, o, 32))) continue;
        return { key: key++, item: it, ...r, on: true };
      }
      return null;
    };

    const layout = () => {
      timers.splice(0).forEach(clearTimeout);
      // fill the free space
      const target = Math.min(set.length, window.innerWidth < 820 ? 2 : 4);
      const pool = [...set].sort(() => Math.random() - 0.5);
      const next: Slot[] = [];
      for (const it of pool) {
        if (next.length >= target) break;
        const s = place(it, next);
        if (s) next.push(s);
      }
      current = next;
      setSlots(next);
      if (!reduce) next.forEach((s, i) => schedule(s.key, 12000 + i * 4000 + Math.random() * 6000));
    };

    // fade one slot out, then bring in an image that isn't showing, elsewhere
    const schedule = (slotKey: number, delay: number) => {
      timers.push(
        window.setTimeout(() => {
          current = current.map((s) => (s.key === slotKey ? { ...s, on: false } : s));
          setSlots(current);
          timers.push(
            window.setTimeout(() => {
              const others = current.filter((s) => s.key !== slotKey);
              // anything not shown by another slot (the fading one may move elsewhere)
              const showing = new Set(others.map((s) => s.item.src));
              const free = set.filter((it) => !showing.has(it.src));
              const pick = free[Math.floor(Math.random() * free.length)];
              const s = pick ? place(pick, others) : null;
              current = s ? [...others, s] : current.map((x) => (x.key === slotKey ? { ...x, on: true } : x));
              setSlots(current);
              schedule(s ? s.key : slotKey, 14000 + Math.random() * 8000);
            }, 1400),
          );
        }, delay),
      );
    };

    const start = window.setTimeout(layout, 300);
    let resizeT = 0;
    const onResize = () => {
      clearTimeout(resizeT);
      resizeT = window.setTimeout(layout, 300);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(start);
      clearTimeout(resizeT);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", onResize);
    };
  }, [scene]);

  return (
    <div ref={ref} className="bg-plates" aria-hidden>
      {slots.map((s) => (
        <div key={s.key} className="bg-plate" data-on={s.on} style={{ left: s.x, top: s.y, width: s.w, height: s.h }}>
          <DitherPlate src={s.item.src} cell={2} duration={2.4} radius={90} />
        </div>
      ))}
    </div>
  );
}
