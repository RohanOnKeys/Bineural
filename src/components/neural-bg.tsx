"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page background: a network that grows from a seed on the left and fans
 * out to the right, like a search spreading through possibilities. Each node
 * connects to a parent (plus the odd long cross-link); edges draw themselves
 * in, a few nodes are marked as "discoveries". When the network has crossed
 * the screen it holds, fades, and grows again from a new seed.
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

type Node = { x: number; y: number; born: number; hi: boolean };
type Edge = { a: number; b: number; cx: number; cy: number; born: number; dur: number; baked: boolean };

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

    // dither layer: network density accumulates in a low-res buffer (one pixel
    // per cell) and is shown through an 8×8 Bayer dither under the clean lines
    const CELL = 3;
    const dens = document.createElement("canvas");
    const dctx = dens.getContext("2d", { willReadFrequently: true })!;
    const dout = document.createElement("canvas");
    const doctx = dout.getContext("2d")!;
    let dimg = doctx.createImageData(1, 1);
    let cols: number[][] = [];
    let densDirty = true;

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
    let state: "grow" | "hold" | "fade" = "grow";
    let stateAt = 0;
    let fade = 1;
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
      dens.width = dout.width = Math.ceil(SW / CELL);
      dens.height = dout.height = Math.ceil(SH / CELL);
      dimg = doctx.createImageData(dout.width, dout.height);
      cols = [];
      reset(performance.now() / 1000, true);
    };

    const reset = (now: number, instant = false) => {
      generation++;
      r = rng(seed * 7919 + generation * 104729);
      nodes = [];
      edges = [];
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, baked.width, baked.height);
      dctx.setTransform(1, 0, 0, 1, 0, 0);
      dctx.clearRect(0, 0, dens.width, dens.height);
      densDirty = true;
      x0 = W * (0.015 + r() * 0.025);
      cy = H * (0.46 + r() * 0.08);
      // a small cluster at the seed
      for (let i = 0; i < 6; i++) nodes.push({ x: x0 + r() * 30, y: cy + (r() - 0.5) * 24, born: now, hi: i < 3 });
      state = "grow";
      stateAt = now;
      fade = 1;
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
      c.strokeStyle = lineColor((A.x + B.x) / 2);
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
      c.fillStyle = grad(tone(n.x), dark ? 0.9 : 0.85);
      c.fillRect(n.x - 1.1, n.y - 1.1, 2.2, 2.2);
    };

    const bake = (e: Edge) => {
      frameT(bctx, dpr);
      bctx.lineWidth = 0.6;
      drawEdge(bctx, e, 1);
      drawDot(bctx, nodes[e.b]);
      if (e.a < 6) drawDot(bctx, nodes[e.a]);
      e.baked = true;
      // add to the density field: a soft glow per node, a faint trace per edge
      const A = nodes[e.a];
      const B = nodes[e.b];
      frameT(dctx, 1 / CELL);
      dctx.globalCompositeOperation = "lighter";
      dctx.strokeStyle = "rgba(255,0,0,0.014)";
      dctx.lineWidth = CELL * 2;
      dctx.beginPath();
      dctx.moveTo(A.x, A.y);
      dctx.quadraticCurveTo(e.cx, e.cy, B.x, B.y);
      dctx.stroke();
      const g = dctx.createRadialGradient(B.x, B.y, 0, B.x, B.y, 22);
      g.addColorStop(0, "rgba(255,0,0,0.035)");
      g.addColorStop(1, "rgba(255,0,0,0)");
      dctx.fillStyle = g;
      dctx.fillRect(B.x - 22, B.y - 22, 44, 44);
      densDirty = true;
    };

    // 8×8 Bayer thresholds (0..255)
    const BAYER = new Uint8Array(64);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        let v = 0;
        for (let bit = 0, w = 16; bit < 3; bit++, w >>= 2) {
          const xb = (x >> bit) & 1;
          const yb = (y >> bit) & 1;
          v += w * ((xb ^ yb) * 2 + yb);
        }
        BAYER[y * 8 + x] = Math.round((v / 64 + 1 / 128) * 255);
      }

    const ditherPass = () => {
      if (!cols.length)
        // colours run along the growth axis: across on wide screens, down on tall ones
        cols = Array.from({ length: swap ? dens.height : dens.width }, (_, x) => {
          const m = grad(tone(x * CELL)).match(/\d+/g)!.map(Number);
          return [m[0], m[1], m[2]];
        });
      const src = dctx.getImageData(0, 0, dens.width, dens.height).data;
      const dst = dimg.data;
      const DW = dens.width;
      const gain = dark ? 1 : 0.85;
      for (let y = 0; y < dens.height; y++) {
        const by = (y & 7) * 8;
        for (let x = 0; x < DW; x++) {
          const o = (y * DW + x) * 4;
          const d = ((src[o] * src[o + 3]) / 255) * gain;
          if (d > BAYER[by + (x & 7)]) {
            const c = cols[swap ? y : x];
            dst[o] = c[0];
            dst[o + 1] = c[1];
            dst[o + 2] = c[2];
            dst[o + 3] = 130;
          } else dst[o + 3] = 0;
        }
      }
      doctx.putImageData(dimg, 0, 0);
      densDirty = false;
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
              state = "hold";
              stateAt = now;
              break;
            }
          }
        }
      } else if (state === "hold" && now - stateAt > 9) {
        state = "fade";
        stateAt = now;
      } else if (state === "fade") {
        fade = 1 - Math.min(1, (now - stateAt) / 2.2);
        if (fade <= 0) reset(now);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = fade;
      // the dither cloud first, then the clean lines on top
      if (densDirty) ditherPass();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(dout, 0, 0, dout.width * CELL * dpr, dout.height * CELL * dpr);
      ctx.drawImage(baked, 0, 0);
      frameT(ctx, dpr);
      ctx.lineWidth = 0.6;

      for (const e of edges) {
        if (e.baked) continue;
        const t = (now - e.born) / e.dur;
        if (t >= 1 && now > nodes[e.b].born) bake(e);
        else drawEdge(ctx, e, Math.max(0, Math.min(1, t)));
      }

      // discovery nodes: white core and a ring that breathes
      for (const n of nodes) {
        if (!n.hi || now < n.born) continue;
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
      dctx.setTransform(1, 0, 0, 1, 0, 0);
      dctx.clearRect(0, 0, dens.width, dens.height);
      edges.forEach((e) => e.baked && bake(e));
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
