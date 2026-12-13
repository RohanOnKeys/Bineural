"use client";

import { useEffect, useRef } from "react";

/**
 * The opening, filling the whole frame: clusters of nodes joined by dotted pixel
 * lines. Each node is a small block of dithered engraving (the sprites in
 * /plates/nodes.webp); it lights up when a signal reaches it and sometimes
 * passes the signal on, so activity spreads through a cluster and now and then
 * jumps to the next. Nodes near the cursor fire too. Everything sits on a pixel
 * grid, a little quieter behind the headline and the banner.
 */

const CELL = 12; // the pixel grid, in CSS px
// the sprite sheet: 10 columns of 128px slots; rows 0-3 dim, 4-7 lit, row r of SIZES[r] (drawn at half size)
const SLOT = 128;
const SIZES = [48, 72, 96, 120];
const GREENS = ["#3a403b", "#46514a", "#56685b", "#6f8f79", "#93ab9a", "#bccbbf"]; // washed sage greens, dim to light

type Node = { x: number; y: number; size: number; heat: number; links: number[]; tone: number; kind: number; col: number };
type Pulse = { from: number; to: number; t: number; speed: number };

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

function build(w: number, h: number) {
  const r = rng(7);
  const snap = (v: number) => Math.round(v / CELL) * CELL;
  // how strongly the field shows here: everywhere, a little quieter behind the centred headline,
  // and not at all in the strip along the top, where the header sits
  const room = (x: number, y: number) => {
    if (y < 110) return 0;
    const behind = Math.abs(x - w / 2) < Math.min(w * 0.3, 300) && Math.abs(y - h / 2) < 70;
    return behind ? 0.35 : 1;
  };
  const nodes: Node[] = [];
  const groups: number[][] = [];
  const count = Math.round(Math.min(16, Math.max(7, (w * h) / 95000)));
  for (let g = 0; g < count; g++) {
    let cx = 0;
    let cy = 0;
    for (let tries = 0; tries < 40; tries++) {
      cx = w * (0.04 + r() * 0.92);
      cy = h * (0.06 + r() * 0.86);
      if (room(cx, cy) > 0.6 || tries > 3) break;
    }
    const spread = Math.min(w, h) * (0.11 + r() * 0.09);
    const members: number[] = [];
    const n = 12 + Math.floor(r() * 14);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = spread * Math.sqrt(-2 * Math.log(1 - r() * 0.98)) * 0.6;
      const x = snap(cx + Math.cos(a) * d * 1.3);
      const y = snap(cy + Math.sin(a) * d);
      if (x < CELL || y < 110 || x > w - CELL || y > h - CELL || r() > room(x, y) + 0.3) continue;
      members.push(nodes.length);
      nodes.push({ x, y, size: 0, heat: 0, links: [], tone: r(), kind: 0, col: Math.floor(r() * 10) });
    }
    groups.push(members);
  }
  const link = (a: number, b: number) => {
    if (a === b || nodes[a].links.includes(b)) return;
    nodes[a].links.push(b);
    nodes[b].links.push(a);
  };
  // within a cluster: each node to its nearest few
  for (const members of groups) {
    for (const a of members) {
      const near = members
        .filter((b) => b !== a)
        .sort((p, q) => Math.hypot(nodes[p].x - nodes[a].x, nodes[p].y - nodes[a].y) - Math.hypot(nodes[q].x - nodes[a].x, nodes[q].y - nodes[a].y))
        .slice(0, 2 + Math.floor(r() * 2));
      near.forEach((b) => link(a, b));
    }
  }
  // between clusters: a few long tracts
  for (let g = 0; g < groups.length; g++) {
    for (let k = 0; k < 2; k++) {
      const other = groups[Math.floor(r() * groups.length)];
      if (!groups[g].length || !other.length || other === groups[g]) continue;
      link(groups[g][Math.floor(r() * groups[g].length)], other[Math.floor(r() * other.length)]);
    }
  }
  // the most connected nodes are the biggest blocks; any that would overlap a bigger one shrinks, down to a pixel
  const order = nodes.map((_, i) => i).sort((a, b) => nodes[b].links.length - nodes[a].links.length);
  const placed: number[] = [];
  for (const i of order) {
    const n = nodes[i];
    n.kind = n.links.length > 4 ? 3 : n.links.length > 3 ? 2 : n.links.length > 2 ? 1 : 0;
    while (n.kind >= 0) {
      const half = SIZES[n.kind] / 4 + 4;
      const clash = placed.some((j) => {
        const m = nodes[j];
        const other = SIZES[m.kind] / 4;
        return Math.abs(m.x - n.x) < half + other && Math.abs(m.y - n.y) < half + other;
      });
      if (!clash) break;
      n.kind--;
    }
    if (n.kind >= 0) placed.push(i);
    n.size = n.kind >= 0 ? SIZES[n.kind] / 2 : 0; // CSS px; 0 = a plain pixel
  }
  return { nodes, room };
}

export function NodeCluster() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let field = build(1, 1);
    let pulses: Pulse[] = [];
    let raf = 0;
    let last = 0;
    const sprites = new Image();
    sprites.src = "/plates/nodes.webp";
    sprites.onload = () => {
      if (reduce) draw();
    };
    let quiet = 0;
    const mouse = { x: -1e4, y: -1e4 };

    const fire = (i: number, from = -1) => {
      const n = field.nodes[i];
      if (n.heat > 0.55) return; // still lit: let it rest
      n.heat = 1;
      for (const j of n.links) {
        if (j === from || Math.random() > 0.55) continue;
        pulses.push({ from: i, to: j, t: 0, speed: 0.9 + Math.random() * 1.4 });
      }
    };

    const layout = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      field = build(w, h);
      pulses = [];
      if (reduce) {
        field.nodes.forEach((n, i) => (n.heat = i % 9 === 0 ? 1 : 0));
        draw();
      }
    };

    const square = (x: number, y: number, s: number) => ctx.fillRect(Math.round(x), Math.round(y), s, s);

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const { nodes, room } = field;
      // the links: a dotted line, one pixel every two cells
      ctx.fillStyle = GREENS[0];
      for (let a = 0; a < nodes.length; a++) {
        for (const b of nodes[a].links) {
          if (b < a) continue;
          const A = nodes[a];
          const B = nodes[b];
          const len = Math.hypot(B.x - A.x, B.y - A.y);
          const steps = Math.floor(len / 8);
          const f0 = (A.size / 2 + 4) / len;
          const f1 = 1 - (B.size / 2 + 4) / len;
          ctx.globalAlpha = 0.5 * room((A.x + B.x) / 2, (A.y + B.y) / 2) + 0.15;
          for (let s = 1; s < steps; s++) {
            const f = s / steps;
            if (f < f0 || f > f1) continue;
            square(A.x + (B.x - A.x) * f - 1, A.y + (B.y - A.y) * f - 1, 2);
          }
        }
      }
      // the signals: a bright square with a short tail
      for (const p of pulses) {
        const A = nodes[p.from];
        const B = nodes[p.to];
        for (let k = 0; k < 3; k++) {
          const f = Math.max(0, p.t - k * 0.06);
          ctx.globalAlpha = 1 - k * 0.32;
          ctx.fillStyle = k ? GREENS[3] : GREENS[5];
          const s = k ? 3 : 4;
          square(A.x + (B.x - A.x) * f - s / 2, A.y + (B.y - A.y) * f - s / 2, s);
        }
      }
      // the nodes: blocks of dithered engraving, crossfading to their lit version
      ctx.imageSmoothingEnabled = false;
      const ready = sprites.complete && sprites.naturalWidth > 0;
      for (const n of nodes) {
        const a = room(n.x, n.y);
        if (!n.size || !ready) {
          ctx.globalAlpha = a;
          ctx.fillStyle = GREENS[Math.min(5, Math.round(1 + n.tone + n.heat * 3.5))];
          const s = n.heat > 0.2 ? 6 : 4;
          square(n.x - s / 2, n.y - s / 2, s);
          continue;
        }
        const S = SIZES[n.kind];
        const x = Math.round(n.x - n.size / 2);
        const y = Math.round(n.y - n.size / 2);
        ctx.globalAlpha = a * 0.85;
        ctx.drawImage(sprites, n.col * SLOT, n.kind * SLOT, S, S, x, y, n.size, n.size);
        if (n.heat > 0.02) {
          ctx.globalAlpha = Math.min(1, n.heat * 1.4) * a;
          ctx.drawImage(sprites, n.col * SLOT, (n.kind + 4) * SLOT, S, S, x, y, n.size, n.size);
        }
      }
      ctx.globalAlpha = 1;
    };

    const step = (ms: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016);
      last = ms;
      const { nodes } = field;
      if (!nodes.length) return;
      for (const n of nodes) n.heat = Math.max(0, n.heat - dt * 1.1);
      const arrived: Pulse[] = [];
      pulses = pulses.filter((p) => {
        const A = nodes[p.from];
        const B = nodes[p.to];
        p.t += (dt * p.speed * 180) / Math.max(30, Math.hypot(B.x - A.x, B.y - A.y));
        if (p.t < 1) return true;
        arrived.push(p);
        return false;
      });
      for (const p of arrived) fire(p.to, p.from);
      // keep the field alive: a spark now and then, more when it has gone quiet
      quiet += dt;
      if (pulses.length < 6 || quiet > 1.6 + Math.random() * 2) {
        quiet = 0;
        fire(Math.floor(Math.random() * nodes.length));
      }
      if (pulses.length > 160) pulses.splice(0, pulses.length - 160);
      // the cursor sets off what it passes over
      for (let i = 0; i < nodes.length; i++) {
        if (Math.hypot(nodes[i].x - mouse.x, nodes[i].y - mouse.y) < 34) fire(i);
      }
      draw();
    };

    const onMove = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
    };
    const onLeave = () => {
      mouse.x = -1e4;
      mouse.y = -1e4;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      raf = e.isIntersecting && !reduce ? requestAnimationFrame(step) : 0;
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="node-cluster" aria-hidden />;
}
