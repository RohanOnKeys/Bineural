"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * The opening: raw traces run in from the left and meet a line. What leaves on
 * the other side is dots, which settle into words. The traces stir and the dots
 * part around the cursor. On narrow screens it all runs from top to bottom.
 */

const PHRASES = [
  ["open the", "window"],
  ["turn the", "music up"],
  ["call me", "tomorrow"],
  ["where is", "my phone"],
];
const SPAN = 6.4; // seconds per phrase
const ARRIVE = 1.1; // the traces reach the line, then the first words begin
const FLY = 1.1; // a dot's flight
const READ = 1.7; // words arrive left to right over this long

// the type is set at one pixel per dot on a small grid, then read back
const TW = 180;
const TH = 68;

type Dot = { x: number; y: number; from: number; wait: number; tone: number; bow: number };

const setup: Setup = (ctx, w, h) => {
  const tall = w < 760;
  const mid = tall ? h * 0.5 : w / 2;
  const across = tall ? w : h;
  const lanes = tall ? 24 : 36;
  // where a trace runs across the flow, drawing in as it nears the line
  const lane = (k: number, s: number) =>
    across / 2 + ((k + 0.5) / lanes - 0.5) * across * (0.94 - 0.5 * s * s * (3 - 2 * s));

  const type = document.createElement("canvas");
  type.width = TW;
  type.height = TH;
  const tc = type.getContext("2d", { willReadFrequently: true });
  const family = getComputedStyle(document.body).getPropertyValue("--font-sans") || "sans-serif";
  const font = `500 27px ${family}`;
  if (tc) tc.font = font;
  // the longest line of any phrase spans the column exactly
  const used = Math.max(80, ...PHRASES.flat().map((l) => (tc ? tc.measureText(l).width : 0)));

  // the words keep to the page's grid: its right half, or the full width on a phone
  const side = Math.min(48, Math.max(20, w * 0.04));
  const col = Math.min(1152, w - 2 * side);
  const gap = Math.min(64, Math.max(28, w * 0.045));
  const box = tall
    ? { x: side, y: mid + 44, w: col, h: h - mid - 44 }
    : { x: mid + gap, y: 0, w: col / 2 - gap, h };
  const pitch = Math.min(box.w / used, (box.h * 0.9) / TH);
  const left = tall ? box.x + (box.w - used * pitch) / 2 : box.x;
  const top = tall ? box.y : (h - 60 * pitch) / 2;

  const words: Dot[][] = PHRASES.map((lines, p) => {
    const out: Dot[] = [];
    if (!tc) return out;
    tc.clearRect(0, 0, TW, TH);
    tc.font = font;
    lines.forEach((l, i) => tc.fillText(l, 1, 24 + i * 33));
    const px = tc.getImageData(0, 0, TW, TH).data;
    for (let j = 0; j < TH; j++) {
      for (let i = 0; i < TW; i++) {
        if (px[(j * TW + i) * 4 + 3] < 120) continue;
        const n = Math.sin((i * 12.9898 + j * 78.233 + p) * 1.7) * 43758.5453;
        const r = n - Math.floor(n);
        out.push({
          x: left + i * pitch,
          y: top + j * pitch,
          from: Math.floor(r * lanes),
          wait: (i / used) * READ + r * 0.5,
          tone: r,
          bow: (r - 0.5) * 48,
        });
      }
    }
    return out;
  });

  return (t, dark, mouse) => {
    // the traces, sweeping in when the page opens
    const reach = mid * (1 - Math.pow(1 - Math.min(1, t / ARRIVE), 3));
    const near = (x: number, y: number, r: number) =>
      mouse.on * Math.exp(-((x - mouse.x) ** 2 + (y - mouse.y) ** 2) / (r * r));
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.1;
    for (let k = 0; k < lanes; k++) {
      ctx.beginPath();
      for (let a = 0; a <= reach; a += 4) {
        const s = a / mid;
        const p = a - t * (46 + (k % 5) * 9);
        const burst = Math.pow(Math.max(0, Math.sin(p * 0.006 + k * 1.3)), 8);
        const v = Math.sin(p * 0.05 + k * 2.1) * 0.5 + Math.sin(p * 0.13 + k * 4.7) * 0.32 + Math.sin(p * 0.31 + k) * 0.18;
        const l = lane(k, s);
        const stir = tall ? 0 : near(a, l, 110);
        const c = l + v * ((5 + 13 * burst) * (1 - 0.55 * s) + 30 * stir);
        if (tall) ctx.lineTo(c, a);
        else ctx.lineTo(a, c);
      }
      const g = tall ? ctx.createLinearGradient(0, 0, 0, mid) : ctx.createLinearGradient(0, 0, mid, 0);
      const c = green(((k * 7) % 10) / 10, dark);
      g.addColorStop(0, `rgba(${c},0)`);
      g.addColorStop(0.35, `rgba(${c},0.7)`);
      g.addColorStop(1, `rgba(${c},0.95)`);
      ctx.strokeStyle = g;
      ctx.stroke();
    }

    // the line they meet
    const half = across * (tall ? 0.4 : 0.5);
    const bar = tall
      ? ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0)
      : ctx.createLinearGradient(0, h / 2 - half, 0, h / 2 + half);
    const bc = dark ? green(1, true) : green(0.5, false);
    bar.addColorStop(0, `rgba(${bc},0)`);
    bar.addColorStop(0.3, `rgba(${bc},1)`);
    bar.addColorStop(0.7, `rgba(${bc},1)`);
    bar.addColorStop(1, `rgba(${bc},0)`);
    ctx.fillStyle = bar;
    if (tall) ctx.fillRect(w / 2 - half, mid - 1, half * 2, 2);
    else ctx.fillRect(mid - 1, h / 2 - half, 2, half * 2);

    // the words
    const u = Math.max(0, t - ARRIVE * 0.7);
    const at = u % SPAN;
    for (const d of words[Math.floor(u / SPAN) % words.length]) {
      const f = Math.min(1, Math.max(0, (at - d.wait) / FLY));
      const gone = Math.min(1, Math.max(0, (at - (SPAN - 1.1) - d.tone * 0.5) / 0.6));
      if (!f || gone === 1) continue;
      const e = 1 - Math.pow(1 - f, 3);
      const sx = tall ? lane(d.from, 1) : mid;
      const sy = tall ? mid : lane(d.from, 1);
      const bow = Math.sin(e * Math.PI) * d.bow;
      let x = sx + (d.x - sx) * e + (tall ? bow : 0);
      let y = sy + (d.y - sy) * e + (tall ? 0 : bow);
      const push = near(x, y, 74);
      if (push > 0.01) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const far = Math.hypot(dx, dy) || 1;
        x += (dx / far) * push * 46;
        y += (dy / far) * push * 46;
      }
      const c = green(dark ? 0.62 + d.tone * 0.38 : 0.45 + d.tone * 0.5, dark);
      ctx.fillStyle = `rgba(${c},${((0.25 + 0.75 * e) * (1 - gone)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, pitch * 0.4 * (0.6 + 0.4 * e), 0, Math.PI * 2);
      ctx.fill();
    }
  };
};

export function SignalWords() {
  const ref = useCanvas(setup, 5.2);
  return (
    <canvas ref={ref} className="signal-words" role="img" aria-label="Brain signals run into a line and come out as words" />
  );
}
