"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * About background: columns of small signs falling and fading, after the code
 * rain in The Matrix, with a few that come up on their own. The signs are the
 * ones this work is written in: brainwave bands, the maths of signals, and
 * asterisks. Kept dim, so the page stays easy to read.
 */

const SIGNS = [..."αβγδθλμσφψωΔΣΩ∑∫∂∇√∞≈±×÷∝∈⊗⊕∗*+=<>/|01"];
const FONT = '15px var-mono, "Cambria Math", "Segoe UI Symbol", "Apple Symbols", serif';
const CW = 25;
const RH = 22;

// a fixed pseudo-random number for any pair
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const setup: Setup = (ctx, w, h) => {
  const cols = Math.ceil(w / CW);
  const rows = Math.ceil(h / RH);
  const mono = getComputedStyle(document.body).getPropertyValue("--font-mono") || "monospace";
  const font = FONT.replace("var-mono", mono);
  const drops = Array.from({ length: cols }, (_, c) => ({
    speed: 2.6 + hash(c, 1) * 4.6, // rows a second
    length: 11 + Math.floor(hash(c, 2) * 18),
    rest: 2 + hash(c, 3) * 16, // rows of quiet before the next one
    start: hash(c, 4) * 90,
  }));

  return (t, dark) => {
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const put = (c: number, r: number, alpha: number, tone: number) => {
      // each place changes its sign now and then, out of step with the rest
      const turn = Math.floor(t * (0.25 + hash(c, r) * 0.7) + hash(r, c) * 9);
      ctx.fillStyle = `rgba(${green(tone, dark)},${alpha.toFixed(3)})`;
      ctx.fillText(SIGNS[Math.floor(hash(c * 31 + turn, r * 17) * SIGNS.length)], (c + 0.5) * CW, (r + 0.5) * RH);
    };

    for (let c = 0; c < cols; c++) {
      const d = drops[c];
      const at = (t * d.speed + d.start) % (rows + d.length + d.rest);
      const head = Math.floor(at);
      for (let k = 0; k < d.length; k++) {
        const r = head - k;
        if (r < 0 || r >= rows) continue;
        const left = 1 - (k + at - head) / d.length;
        if (left > 0) put(c, r, (k ? 0.3 : 0.5) * Math.pow(left, 1.3), k ? 0.65 : 0.9);
      }
      // now and then a sign comes up on its own and goes again
      const beat = t * 0.32 + hash(c, 7);
      const lone = Math.floor(hash(c, Math.floor(beat)) * rows * 2.2);
      if (lone < rows) put(c, lone, 0.34 * Math.sin((beat % 1) * Math.PI) ** 2, 0.8);
    }
  };
};

export function SymbolRain() {
  const ref = useCanvas(setup, 12);
  return <canvas ref={ref} className="page-bg" aria-hidden />;
}
