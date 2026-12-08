"use client";

import { green } from "@/lib/green";
import { useCanvas, type Setup } from "@/lib/use-canvas";

/**
 * A graph that never stops: how well a decoder fits, as one person after another
 * puts the device on. Both lines fall with each new person; ours is back almost
 * at once, the one built from scratch is still climbing when the next arrives.
 * Four people make one loop of 40 seconds, and the end meets the start.
 */

const LOOP = 40;
const TURN = 10; // seconds each person stays
const SEEN = 17; // seconds of graph on show

// per person: how high each line gets, and how fast
const OURS = [[0.93, 15], [0.87, 12], [0.95, 17], [0.9, 13]];
const SCRATCH = [[0.6, 1.9], [0.47, 2.4], [0.66, 1.7], [0.53, 2.1]];
const LOW = 0.07;

const wrap = (t: number) => ((t % LOOP) + LOOP) % LOOP;
// small wobbles that fit the loop a whole number of times
const wobble = (t: number, a: number, b: number) =>
  Math.sin((t / LOOP) * Math.PI * 2 * a) * 0.6 + Math.sin((t / LOOP) * Math.PI * 2 * b + 1.3) * 0.4;

const person = (t: number) => {
  const w = wrap(t);
  const k = Math.min(3, Math.floor(w / TURN));
  return { k, before: (k + 3) % 4, u: w / TURN - k };
};
const fall = (from: number, to: number, u: number) => {
  const f = Math.min(1, u / 0.035);
  return from + (to - from) * f * f * (3 - 2 * f);
};
const oursRise = (k: number, u: number) => LOW + (OURS[k][0] - LOW) * (1 - Math.exp(-Math.max(0, u - 0.05) * OURS[k][1]));
const scratchRise = (k: number, u: number) => LOW + (SCRATCH[k][0] - LOW) * Math.pow(u, SCRATCH[k][1]);

const ours = (t: number) => {
  const { k, before, u } = person(t);
  const v = u < 0.035 ? fall(oursRise(before, 1), LOW, u) : oursRise(k, u);
  return v + wobble(t, 31, 53) * 0.012 * v;
};
const scratch = (t: number) => {
  const { k, before, u } = person(t);
  const v = u < 0.035 ? fall(scratchRise(before, 1), LOW, u) : Math.max(LOW, scratchRise(k, u));
  return v + wobble(t, 47, 71) * 0.026 * v;
};

const setup: Setup = (ctx, w, h) => {
  const size = w < 420 ? 16 : 19;
  const family = getComputedStyle(document.body).getPropertyValue("--font-serif") || "serif";
  ctx.font = `${size}px ${family}`;
  const now = w - Math.ceil(ctx.measureText("From scratch").width) - 18; // the pens; their names go to the right
  const top = 16;
  const base = h - 44;
  const y = (v: number) => base - v * (base - top);
  const x = (t: number, at: number) => now - ((t - at) / SEEN) * now;

  return (clock, dark) => {
    const t = clock + 24; // open on a graph that is already under way
    const style = getComputedStyle(document.documentElement);
    const ink = style.getPropertyValue("--ink");
    const muted = style.getPropertyValue("--ink-muted");
    const main = dark ? green(1, true) : green(0.6, false);
    const soft = green(0.45, dark);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.font = `${size}px ${family}`;
    ctx.textBaseline = "middle";

    // everything old fades out at the left edge
    const fade = (c: string, a: number) => {
      const g = ctx.createLinearGradient(0, 0, now, 0);
      g.addColorStop(0, `rgba(${c},0)`);
      g.addColorStop(0.22, `rgba(${c},${a})`);
      g.addColorStop(1, `rgba(${c},${a})`);
      return g;
    };

    ctx.lineWidth = 1;
    ctx.strokeStyle = fade(soft, 0.7);
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.lineTo(now, base);
    ctx.stroke();

    // a mark for every new person
    for (let n = Math.ceil((t - SEEN) / TURN); n * TURN <= t; n++) {
      const px = x(t, n * TURN);
      const a = Math.min(1, px / (now * 0.25));
      ctx.strokeStyle = `rgba(${soft},${(0.55 * a).toFixed(3)})`;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, base);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = Math.min(1, Math.max(0, (px - 44) / 50)); // gone before it meets the edge
      ctx.fillStyle = muted;
      ctx.textAlign = "center";
      ctx.fillText("new person", Math.min(px, w - 44), base + 24);
      ctx.globalAlpha = 1;
    }

    const trace = (f: (t: number) => number, colour: string, width: number) => {
      ctx.strokeStyle = fade(colour, 1);
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let px = 0; px <= now; px += 1.5) ctx.lineTo(px, y(f(t - (1 - px / now) * SEEN)));
      ctx.lineTo(now, y(f(t)));
      ctx.stroke();
    };
    trace(scratch, soft, 1.6);
    trace(ours, main, 3.4);

    const yo = y(ours(t));
    const ys = y(scratch(t));
    const pen = (py: number, r: number, c: string) => {
      ctx.fillStyle = `rgb(${c})`;
      ctx.beginPath();
      ctx.arc(now, py, r, 0, Math.PI * 2);
      ctx.fill();
    };
    pen(ys, 3.4, soft);
    pen(yo, 6, main);

    // names ride with their pens, and keep clear of each other
    const room = Math.max(0, size * 1.25 - (ys - yo)) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.fillText("Bineural", now + 14, yo - room);
    ctx.fillStyle = muted;
    ctx.fillText("From scratch", now + 14, Math.min(ys + room, base));
  };
};

export function MovingGraph() {
  const ref = useCanvas(setup, 2);
  return (
    <canvas
      ref={ref}
      className="graph-art"
      role="img"
      aria-label="A moving graph: with each new person, Bineural fits again almost at once, while a decoder built from scratch climbs slowly"
    />
  );
}
