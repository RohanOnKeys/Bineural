"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page background: a network that grows from a seed on the left and fans
 * out to the right, like a search spreading through possibilities. Each node
 * connects to a parent (plus the odd long cross-link); edges draw themselves
 * in, a few nodes are marked as "discoveries". Once it has crossed the screen
 * it stays alive: tips keep retracting into their parents while new branches
 * sprout from anywhere in every direction, so it reshapes itself forever.
 *
 * Settled edges are drawn once into an offscreen layer; only new edges and the
 * pulsing discovery rings are redrawn each frame.
 */

const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
const grad = (t: number, a = 1) => {
  t = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  const f = (t - s0) / (s1 - s0);
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};

type Node = { x: number; y: number; born: number; hi: boolean; dead?: boolean; fresh?: boolean };
type Edge = {
  a: number;
  b: number;
  cx: number;
  cy: number;
  born: number;
  dur: number;
  baked: boolean;
  dying?: number; // when it started retracting
  fresh?: boolean; // grown in the live phase: drawn blue
  gone?: boolean;
};

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/**
 * `warm` shifts the colours toward the orange end of the logo gradient
 * (0 = full blue→orange, 1 = orange only).
 */
export function NeuralBg({ seed = 1, warm = 0 }: { seed?: number; warm?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const baked = document.createElement("canvas");
    const bctx = baked.getContext("2d")!;


    // W/H are the network's own frame. On a portrait screen the frame is turned
    // a quarter so the network grows top to bottom; `swap` maps it back.
    let W = 0;
    let H = 0;
    let swap = false;
    let dpr = 1;
    const frameT = (c: CanvasRenderingContext2D, k: number) =>
      swap ? c.setTransform(0, k, k, 0, 0, 0) : c.setTransform(k, 0, 0, k, 0, 0);
    let dark = document.documentElement.dataset.theme === "dark";
    let nodes: Node[] = [];
    let edges: Edge[] = [];
    let r = rng(seed * 7919);
    let x0 = 0;
    let cy = 0;
    // grow: forms left to right to full width; live: keeps pruning tips and regrowing in every direction
    let state: "grow" | "live" = "grow";
    let stateAt = 0;
    const fade = 1;
    let lastBatch = 0;
    let raf = 0;
    let lastSpawn = 0;
    let generation = 0;

    const MAX = () => Math.round(Math.min(4800, (W * H) / 260));

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const SW = window.innerWidth;
      const SH = window.innerHeight;
      swap = SH > SW;
      W = swap ? SH : SW;
      H = swap ? SW : SH;
      canvas.width = baked.width = Math.round(SW * dpr);
      canvas.height = baked.height = Math.round(SH * dpr);
      reset(performance.now() / 1000, true);
    };

    const reset = (now: number, instant = false) => {
      generation++;
      r = rng(seed * 7919 + generation * 104729);
      nodes = [];
      edges = [];
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, baked.width, baked.height);
      x0 = W * (0.015 + r() * 0.025);
      cy = H * (0.46 + r() * 0.08);
      // a small cluster at the seed
      for (let i = 0; i < 6; i++) nodes.push({ x: x0 + r() * 30, y: cy + (r() - 0.5) * 24, born: now, hi: i < 3 });
      state = "grow";
      stateAt = now;
      if (instant && reduce) {
        while (nodes.length < MAX()) spawn(now - 10);
        edges.forEach((e) => bake(e));
      }
    };

    // opens quickly and reaches (almost) the full height of the screen
    const halfWidth = (x: number) => Math.min(H * 0.56, 40 + (x - x0) * 1.15);

    const spawn = (now: number) => {
      const n = nodes.length;
      // prefer recent nodes (the frontier) so growth moves rightward
      const pi = Math.max(0, n - 1 - Math.floor(Math.pow(r(), 1.6) * Math.min(n, 420)));
      const p = nodes[pi];
      const step = 18 + r() * 70;
      const x = p.x + step;
      let y = p.y + (r() - 0.5) * step * 2.8;
      const hw = halfWidth(x);
      y = Math.min(cy + hw, Math.max(cy - hw, y));
      if (x > W * 1.08) return false;
      const hi = r() < 0.022;
      nodes.push({ x, y, born: now + 0.2, hi });
      const ci = nodes.length - 1;
      const link = (a: number) => {
        const A = nodes[a];
        const bend = (r() - 0.5) * 0.5;
        edges.push({
          a,
          b: ci,
          cx: (A.x + x) / 2 - (y - A.y) * bend,
          cy: (A.y + y) / 2 + (x - A.x) * bend,
          born: now,
          dur: 0.2 + r() * 0.3,
          baked: false,
        });
      };
      link(pi);
      // long cross-links back into the network
      if (r() < 0.55) link(Math.floor(r() * Math.max(1, n * 0.9)));
      if (r() < 0.18) link(Math.floor(r() * n));
      return true;
    };

    const tone = (x: number) => warm + (1 - warm) * (x / W);
    const lineColor = (x: number) => grad(tone(x), dark ? 0.24 : 0.32);

    const drawEdge = (c: CanvasRenderingContext2D, e: Edge, t: number) => {
      const A = nodes[e.a];
      const B = nodes[e.b];
      // new growth is blue, the cool end of the logo gradient
      c.strokeStyle = e.fresh ? grad(0.04, dark ? 0.42 : 0.5) : lineColor((A.x + B.x) / 2);
      c.beginPath();
      if (t >= 1) {
        c.moveTo(A.x, A.y);
        c.quadraticCurveTo(e.cx, e.cy, B.x, B.y);
      } else {
        // partial quadratic: sample along the curve
        c.moveTo(A.x, A.y);
        const steps = 12;
        for (let i = 1; i <= steps; i++) {
          const u = (i / steps) * t;
          const x = (1 - u) ** 2 * A.x + 2 * (1 - u) * u * e.cx + u * u * B.x;
          const y = (1 - u) ** 2 * A.y + 2 * (1 - u) * u * e.cy + u * u * B.y;
          c.lineTo(x, y);
        }
      }
      c.stroke();
    };

    const drawDot = (c: CanvasRenderingContext2D, n: Node) => {
      c.fillStyle = n.fresh ? grad(0.04, 0.95) : grad(tone(n.x), dark ? 0.9 : 0.85);
      c.fillRect(n.x - 1.1, n.y - 1.1, 2.2, 2.2);
    };

    const bake = (e: Edge) => {
      frameT(bctx, dpr);
      bctx.lineWidth = 0.6;
      drawEdge(bctx, e, 1);
      drawDot(bctx, nodes[e.b]);
      if (e.a < 6) drawDot(bctx, nodes[e.a]);
      e.baked = true;
    };

    // ---- live phase: prune leaves, regrow anywhere
    const rebake = () => {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, baked.width, baked.height);
      for (const e of edges) if (e.baked && !e.dying && !e.gone) bake(e);
    };

    const pickAlive = () => {
      for (let k = 0; k < 20; k++) {
        const i = Math.floor(r() * nodes.length);
        if (!nodes[i].dead) return i;
      }
      return 0;
    };

    // grow a new branch from a random node, in any direction, staying on screen
    const sprout = (now: number) => {
      for (let tries = 0; tries < 8; tries++) {
        const pi = pickAlive();
        const p = nodes[pi];
        const ang = r() * Math.PI * 2;
        const step = 18 + r() * 60;
        const x = p.x + Math.cos(ang) * step;
        const y = p.y + Math.sin(ang) * step;
        if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue;
        nodes.push({ x, y, born: now + 0.25, hi: r() < 0.02, fresh: true });
        const ci = nodes.length - 1;
        const link = (a: number) => {
          const A = nodes[a];
          const bend = (r() - 0.5) * 0.5;
          edges.push({
            a,
            b: ci,
            cx: (A.x + x) / 2 - (y - A.y) * bend,
            cy: (A.y + y) / 2 + (x - A.x) * bend,
            born: now,
            dur: 0.3 + r() * 0.35,
            baked: false,
            fresh: true,
          });
        };
        link(pi);
        // sometimes a second link to a nearby node, so it stays a network
        if (r() < 0.4)
          for (let k = 0; k < 12; k++) {
            const j = pickAlive();
            const q = nodes[j];
            if (j !== pi && j !== ci && Math.hypot(q.x - x, q.y - y) < 150) {
              link(j);
              break;
            }
          }
        return;
      }
    };

    // drop dead nodes and finished edges so the arrays do not grow forever
    const compact = () => {
      const remap = new Int32Array(nodes.length).fill(-1);
      const kept: Node[] = [];
      nodes.forEach((n, i) => {
        if (!n.dead) {
          remap[i] = kept.length;
          kept.push(n);
        }
      });
      edges = edges
        .filter((e) => !e.gone && remap[e.a] >= 0 && remap[e.b] >= 0)
        .map((e) => ({ ...e, a: remap[e.a], b: remap[e.b] }));
      nodes = kept;
    };

    const liveBatch = (now: number) => {
      const alive = nodes.reduce((c, n) => c + (n.dead ? 0 : 1), 0);
      const K = Math.max(6, Math.round(alive * 0.006));
      // degree over edges that are still standing
      const deg = new Int32Array(nodes.length);
      const lastEdge = new Int32Array(nodes.length).fill(-1);
      edges.forEach((e, i) => {
        if (e.gone || e.dying) return;
        deg[e.a]++;
        deg[e.b]++;
        lastEdge[e.a] = i;
        lastEdge[e.b] = i;
      });
      // prune: leaves retract back into their parent
      let pruned = 0;
      for (let tries = 0; tries < K * 12 && pruned < K; tries++) {
        const i = Math.floor(r() * nodes.length);
        const n = nodes[i];
        if (i < 6 || n.dead || deg[i] !== 1 || now - n.born < 2) continue;
        const e = edges[lastEdge[i]];
        if (!e || e.dying) continue;
        if (e.a === i) {
          // make the leaf the far end so it retracts toward the parent
          e.a = e.b;
          e.b = i;
        }
        e.dying = now;
        e.baked = false;
        deg[i] = 0;
        deg[e.a]--;
        pruned++;
      }
      if (pruned) rebake();
      // regrow about as many as were pruned
      for (let k = 0; k < Math.max(pruned, K - 2); k++) sprout(now);
      if (nodes.length - alive > 1500) compact();
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      const now = ms / 1000;

      if (state === "grow") {
        const rate = nodes.length < 40 ? 60 : 520;
        const due = Math.floor((now - lastSpawn) * rate);
        if (due > 0) {
          lastSpawn = now;
          for (let i = 0; i < Math.min(due, 36); i++) {
            if (nodes.length >= MAX() || !spawn(now)) {
              state = "live";
              stateAt = now;
              break;
            }
          }
        }
      } else if (now - stateAt > 1.5 && now - lastBatch > 0.3) {
        lastBatch = now;
        liveBatch(now);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = fade;
      ctx.drawImage(baked, 0, 0);
      frameT(ctx, dpr);
      ctx.lineWidth = 0.6;

      for (const e of edges) {
        if (e.baked || e.gone) continue;
        if (e.dying !== undefined) {
          const t = 1 - (now - e.dying) / 0.6;
          if (t <= 0) {
            e.gone = true;
            nodes[e.b].dead = true;
          } else drawEdge(ctx, e, t * t * (3 - 2 * t));
          continue;
        }
        const t = (now - e.born) / e.dur;
        if (t >= 1 && now > nodes[e.b].born) bake(e);
        else drawEdge(ctx, e, Math.max(0, Math.min(1, t)));
      }

      // discovery nodes: white core and a ring that breathes
      for (const n of nodes) {
        if (!n.hi || n.dead || now < n.born) continue;
        const age = now - n.born;
        const pop = Math.min(1, age / 0.5);
        const ring = 5 + Math.sin(age * 1.6 + n.x) * 0.8;
        ctx.globalAlpha = fade * pop;
        ctx.strokeStyle = dark ? "rgba(236,235,230,0.55)" : "rgba(23,24,27,0.45)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(n.x, n.y, ring, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = dark ? "#f5f4f0" : "#17181b";
        ctx.beginPath();
        ctx.arc(n.x, n.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 0.6;
      }
      ctx.globalAlpha = 1;
    };

    const themeObs = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      // re-bake settled edges in the new colours
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, baked.width, baked.height);
      edges.forEach((e) => e.baked && !e.dying && !e.gone && bake(e));
      if (reduce) frame(performance.now());
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let lastW = window.innerWidth;
    const onResize = () => {
      const turned = window.innerHeight > window.innerWidth !== swap;
      if (!turned && Math.abs(window.innerWidth - lastW) < 60) return;
      lastW = window.innerWidth;
      resize();
      if (reduce) frame(performance.now());
    };
    window.addEventListener("resize", onResize);

    resize();
    lastSpawn = performance.now() / 1000;
    if (reduce) {
      frame(performance.now());
      cancelAnimationFrame(raf);
    } else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      themeObs.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [seed, warm]);

  return <canvas ref={ref} className="neural-bg" aria-hidden />;
}
