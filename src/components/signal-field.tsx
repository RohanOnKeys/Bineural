"use client";

import { useEffect, useRef } from "react";
import { DitherPlate } from "@/components/dither-plate";

/**
 * Landing field: EEG-like signal lines run down from the top of the page. Behind
 * the headline they are parallel squiggles; below it they funnel into the brain.
 * The signal flows down each line and quiets as the lines converge.
 */

const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
const rgb = (t: number) => {
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  const f = Math.min(1, Math.max(0, (t - s0) / (s1 - s0)));
  return c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
};

export function SignalField({ hero, children }: { hero: React.ReactNode; children?: React.ReactNode }) {
  const fieldRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const brainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const heroEl = heroRef.current;
    const brain = brainRef.current;
    const ctx = canvas?.getContext("2d");
    if (!field || !canvas || !heroEl || !brain || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TOP = 72; // the canvas starts under the header

    type Line = { x: number; col: number[]; a: number; ph: number; f: number[]; sp: number; amp: number; burst: number };
    let lines: Line[] = [];
    let W = 0;
    let H = 0; // canvas height in css px (top of page to the brain)
    let y1 = 0; // where the funnel starts
    let cx = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let dark = document.documentElement.dataset.theme === "dark";

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = field.clientWidth;
      const fb = field.getBoundingClientRect();
      const bb = brain.getBoundingClientRect();
      const hb = heroEl.getBoundingClientRect();
      cx = bb.left - fb.left + bb.width / 2;
      H = bb.top - fb.top + bb.height * 0.08 + TOP;
      y1 = hb.bottom - fb.top + TOP - hb.height * 0.12;
      canvas.style.height = `${H}px`;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const n = Math.round(Math.min(240, Math.max(90, W / 7)));
      lines = Array.from({ length: n }, (_, i) => {
        const s = i / (n - 1);
        return {
          x: -W * 0.06 + s * W * 1.12,
          // logo colours, mixed through the field rather than banded
          col: rgb([0, 0.3, 0.5, 0.68, 0.85, 1][Math.floor(Math.random() * 6)]),
          a: 0.1 + Math.random() * 0.24,
          ph: Math.random() * 1000,
          f: [0.021 + Math.random() * 0.02, 0.063 + Math.random() * 0.05, 0.17 + Math.random() * 0.12],
          sp: 18 + Math.random() * 26,
          amp: 2.5 + Math.random() * 4.5,
          burst: Math.random(),
        };
      });
    };

    // how far a line has been pulled in toward the brain at height y (1 = fully spread).
    // The bend starts gently halfway down the hero and eases all the way in, with no kink.
    const spread = (y: number) => {
      const start = y1 * 0.55;
      if (y <= start) return 1;
      const s = Math.min(1, (y - start) / Math.max(1, H - start));
      const e = s * s * s * (s * (s * 6 - 15) + 10); // smootherstep
      return 1 - e;
    };

    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      const step = 5;
      for (const L of lines) {
        ctx.beginPath();
        for (let y = 0; y <= H; y += step) {
          const f = spread(y);
          // EEG-ish signal flowing downward: three bands plus an occasional burst
          const p = y - t * L.sp;
          let v =
            Math.sin(p * L.f[0] + L.ph) * 0.55 +
            Math.sin(p * L.f[1] + L.ph * 1.7) * 0.3 +
            Math.sin(p * L.f[2] + L.ph * 2.3) * 0.15;
          const b = Math.max(0, Math.sin(p * 0.0045 + L.burst * 6.28));
          v *= 1 + 2.2 * Math.pow(b, 10);
          const x = cx + (L.x - cx) * f + v * L.amp * (0.25 + 0.75 * f);
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const [r, g, bl] = L.col;
        ctx.strokeStyle = `rgba(${r},${g},${bl},${(L.a * (dark ? 0.75 : 1)).toFixed(3)})`;
        ctx.stroke();
      }
    };

    const frame = (ms: number) => {
      raf = visible && !reduce ? requestAnimationFrame(frame) : 0;
      draw(ms / 1000);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    const themeObs = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      draw(performance.now() / 1000);
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const ro = new ResizeObserver(() => {
      build();
      draw(performance.now() / 1000);
    });
    ro.observe(field);
    build();
    draw(0);
    if (!reduce) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      themeObs.disconnect();
    };
  }, []);

  return (
    <section ref={fieldRef} className="field">
      <canvas ref={canvasRef} className="field-canvas" aria-hidden />
      <div ref={heroRef} className="field-hero">
        {hero}
      </div>
      <div className="field-funnel">
        <div ref={brainRef} className="field-brain">
          <DitherPlate src="/brain-front.png" cell={3} duration={2.4} radius={140} label="A human brain, front view" />
        </div>
      </div>
      {children}
    </section>
  );
}
