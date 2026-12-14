"use client";

import { useEffect, useRef } from "react";

/**
 * The opening's animation: particles of fine sage dust drift across the frame, gather into neurons
 * as drawn in the old atlases (a cell body, branching dendrites, a long axon with
 * its terminal branches), hold, break apart from the tips inward, drift, and gather again into the
 * next of five patterns (two to seven neurons), shuffled so it never runs the same way. On a 2D canvas, written straight into pixels. Paused off screen; the formed neurons,
 * still, for reduced motion; the plain ground without a canvas.
 */

const DRIFT = 2.6; // seconds the dust drifts before it gathers
const FORM = 3.4; // seconds to gather
const HOLD = 3.6; // seconds the neurons hold
const BREAK = 3.2; // seconds to break apart
const CYCLE = DRIFT + FORM + HOLD + BREAK;
const STEP = 1.7; // css px between points along a branch
const INK = [0x6f, 0x8f, 0x79]; // the sage
const GROUND = [0xf4, 0xf7, 0xf2];

type Rand = () => number;
function rng(seed: number): Rand {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

type Pts = { x: number[]; y: number[]; o: number[] };

/** a branch: a gently wandering stroke that tapers, and may fork at its end */
function branch(P: Pts, r: Rand, x: number, y: number, ang: number, len: number, w0: number, depth: number, d0: number, dMax: number) {
  const n = Math.max(2, Math.round(len / STEP));
  let bend = (r() - 0.5) * 0.04;
  for (let i = 0; i < n; i++) {
    const w = w0 * (1 - (0.45 * i) / n);
    bend += (r() - 0.5) * 0.012;
    bend *= 0.96;
    ang += bend;
    x += Math.cos(ang) * STEP;
    y += Math.sin(ang) * STEP;
    const k = Math.max(1, Math.round(w / 1.4));
    for (let j = 0; j < k; j++) {
      const off = (r() - 0.5) * w;
      P.x.push(x - Math.sin(ang) * off);
      P.y.push(y + Math.cos(ang) * off);
      P.o.push(Math.min(1, (d0 + i * STEP) / dMax));
    }
  }
  if (depth > 0) {
    const forks = r() < 0.25 ? 3 : 2;
    for (let b = 0; b < forks; b++) {
      const spread = (b - (forks - 1) / 2) * (0.45 + r() * 0.35);
      branch(P, r, x, y, ang + spread, len * (0.6 + r() * 0.25), w0 * 0.62, depth - 1, d0 + len, dMax);
    }
  }
}

/** a filled blob: the cell body, a little pyramidal, or a terminal bouton */
function blob(P: Pts, r: Rand, cx: number, cy: number, rx: number, ry: number, rot: number, o: number) {
  const n = Math.round((Math.PI * rx * ry) / (STEP * STEP * 0.55));
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const lx = Math.cos(a) * rx * d;
    const ly = Math.sin(a) * ry * d * (1 - 0.35 * (Math.cos(a) * 0.5 + 0.5)); // narrower toward one end
    P.x.push(cx + lx * Math.cos(rot) - ly * Math.sin(rot));
    P.y.push(cy + lx * Math.sin(rot) + ly * Math.cos(rot));
    P.o.push(o);
  }
}

/** a neuron in a pattern: where its body sits (0..1 of the frame), its size, and which neuron its
 * axon reaches toward (or, with none, the direction it heads off in) */
type Cell = { u: number; v: number; size: number; to?: number; dir?: number };

/** five patterns, each with its own number of neurons; laid out for a wide frame, turned for a tall one */
const PATTERNS: Cell[][] = [
  // a pair, facing each other
  [
    { u: 0.24, v: 0.52, size: 1.4, to: 1 },
    { u: 0.77, v: 0.46, size: 1.4, to: 0 },
  ],
  // three, in a triangle
  [
    { u: 0.22, v: 0.3, size: 1.12, to: 1 },
    { u: 0.78, v: 0.36, size: 1.12, to: 2 },
    { u: 0.42, v: 0.78, size: 1.12, to: 0 },
  ],
  // four, in the corners
  [
    { u: 0.18, v: 0.3, size: 1, to: 1 },
    { u: 0.8, v: 0.26, size: 1, to: 3 },
    { u: 0.3, v: 0.76, size: 1, to: 0 },
    { u: 0.74, v: 0.74, size: 1, to: 2 },
  ],
  // a relay of five, each handing on to the next
  [
    { u: 0.08, v: 0.34, size: 0.78, to: 1 },
    { u: 0.28, v: 0.7, size: 0.78, to: 2 },
    { u: 0.5, v: 0.8, size: 0.78, to: 3 },
    { u: 0.72, v: 0.3, size: 0.78, to: 4 },
    { u: 0.92, v: 0.66, size: 0.78, dir: 0.4 },
  ],
  // one large neuron and six small ones, all reaching toward it
  [
    { u: 0.74, v: 0.58, size: 1.5, dir: 2.6 },
    { u: 0.1, v: 0.2, size: 0.6, to: 0 },
    { u: 0.3, v: 0.13, size: 0.6, to: 0 },
    { u: 0.52, v: 0.16, size: 0.6, to: 0 },
    { u: 0.08, v: 0.62, size: 0.6, to: 0 },
    { u: 0.24, v: 0.86, size: 0.6, to: 0 },
    { u: 0.47, v: 0.84, size: 0.6, to: 0 },
  ],
];

/** one of the patterns, drawn afresh each time (its own seed) */
function neurons(W: number, H: number, seed: number, pattern: Cell[]): Pts {
  const r = rng(seed);
  const P: Pts = { x: [], y: [], o: [] };
  const s = Math.min(W, H);
  const tall = H > W * 1.1;
  const somata = pattern.map(({ u, v }) => {
    const [a, b] = tall ? [v, u] : [u, v]; // a tall frame: the layout turned
    return [(a + (r() - 0.5) * 0.06) * W, (b + (r() - 0.5) * 0.06) * H];
  });
  const dMax = s * 0.55;
  somata.forEach(([cx, cy], i) => {
    const z = pattern[i].size * (tall ? 0.85 : 1);
    const wz = Math.sqrt(z);
    const sr = s * (0.018 + r() * 0.008) * z;
    const apical = -Math.PI / 2 + (r() - 0.5) * 1.2; // the main dendrite, roughly upward
    blob(P, r, cx, cy, sr * 1.25, sr, apical + Math.PI / 2, 0);
    // dendrites: one long apical, five to seven around the body
    branch(P, r, cx, cy, apical, s * (0.12 + r() * 0.06) * z, 3.2 * wz, 3, 0, dMax);
    const nd = 5 + Math.floor(r() * 3);
    for (let k = 0; k < nd; k++) {
      const a = apical + Math.PI * 0.35 + (k / nd) * Math.PI * 1.3 + (r() - 0.5) * 0.3;
      branch(P, r, cx, cy, a, s * (0.05 + r() * 0.06) * z, 2.4 * wz, 2 + (r() < 0.4 ? 1 : 0), 0, dMax);
    }
    // the axon: long, toward its neuron, ending in terminal branches with boutons
    const to = pattern[i].to;
    let ang: number, len: number;
    if (to !== undefined) {
      const [tx, ty] = somata[to];
      ang = Math.atan2(ty - cy, tx - cx) + (r() - 0.5) * 0.5;
      len = Math.hypot(tx - cx, ty - cy) * (0.6 + r() * 0.2);
    } else {
      const d = pattern[i].dir ?? 0;
      ang = (tall ? Math.PI / 2 - d : d) + (r() - 0.5) * 0.4;
      len = s * 0.45 * z;
    }
    let x = cx, y = cy, bend = 0;
    const n = Math.round(len / STEP);
    for (let k = 0; k < n; k++) {
      bend += (r() - 0.5) * 0.006;
      bend *= 0.985;
      ang += bend;
      x += Math.cos(ang) * STEP;
      y += Math.sin(ang) * STEP;
      const w = (k < 10 ? 3 - k * 0.15 : 1.4) * wz; // the hillock tapers into the axon
      const m = Math.max(1, Math.round(w / 1.4));
      for (let j = 0; j < m; j++) {
        const off = (r() - 0.5) * w;
        P.x.push(x - Math.sin(ang) * off);
        P.y.push(y + Math.cos(ang) * off);
        P.o.push(Math.min(1, (k * STEP) / dMax));
      }
    }
    const nt = 3 + Math.floor(r() * 3);
    for (let k = 0; k < nt; k++) {
      const a = ang + (k - (nt - 1) / 2) * 0.45 + (r() - 0.5) * 0.2;
      const tl = s * (0.03 + r() * 0.04) * wz;
      branch(P, r, x, y, a, tl, 1.2, 0, len, dMax);
      blob(P, r, x + Math.cos(a) * tl, y + Math.sin(a) * tl, 2.6, 2.6, 0, 1);
    }
  });
  return P;
}

/** which pattern a cycle shows: every five cycles, all five in a fresh random order, never the
 * same pattern twice in a row */
function patternFor(cycle: number): number {
  const order = (round: number): number[] => {
    const r = rng(round * 7919 + 17);
    const a = [0, 1, 2, 3, 4];
    for (let i = 4; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (round > 0) {
      const prev = order(round - 1);
      if (a[0] === prev[4]) [a[0], a[1]] = [a[1], a[0]];
    }
    return a;
  };
  const round = Math.floor(cycle / 5);
  return order(round)[cycle - round * 5];
}

const ease = (v: number) => {
  const c = v < 0 ? 0 : v > 1 ? 1 : v;
  return c * c * (3 - 2 * c);
};

export function Morph() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1;
    let img: ImageData | null = null, buf: Uint32Array | null = null;
    let N = 0;
    let fx = new Float32Array(0), fy = new Float32Array(0), vx = new Float32Array(0), vy = new Float32Array(0);
    let tx = new Float32Array(0), ty = new Float32Array(0), dl = new Float32Array(0), br = new Float32Array(0);
    let cycleNo = -1;
    let raf = 0, visible = true, last = performance.now();
    const t0 = performance.now() - DRIFT * 0.5 * 1000; // open mid-drift: the gathering starts soon

    const abgr = (c: number[]) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
    const ground = abgr(GROUND);
    // the ink, and lighter steps of it for the clearing behind the headline
    const shades = Array.from({ length: 6 }, (_, i) => abgr(INK.map((v, j) => Math.round(v + (GROUND[j] - v) * (i / 5) * 0.82))));

    const shuffle = (a: number[], r: Rand) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    /** a new set of neurons; each particle gets a place in it, or stays dust this time */
    const place = (cycle: number) => {
      const seed = 1 + cycle * 101;
      const P = neurons(W, H, seed, PATTERNS[patternFor(cycle)]);
      const r = rng(seed * 7 + 3);
      const m = P.x.length;
      const formed = Math.min(Math.floor(N * 0.84), m);
      const idx = shuffle(Array.from({ length: m }, (_, i) => i), r);
      const who = shuffle(Array.from({ length: N }, (_, i) => i), r);
      for (let k = 0; k < N; k++) {
        const p = who[k];
        if (k < formed) {
          const q = idx[k];
          tx[p] = P.x[q];
          ty[p] = P.y[q];
          dl[p] = r() * 0.5 + P.o[q] * 0.5; // the bodies gather first, the tips last
          br[p] = (1 - P.o[q]) * 0.7 + r() * 0.3; // and break the other way: tips first
        } else {
          dl[p] = -1;
        }
      }
    };

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(rect.width)), ch = Math.max(1, Math.round(rect.height));
      const changed = cw !== W || ch !== H;
      W = cw;
      H = ch;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      img = ctx.createImageData(canvas.width, canvas.height);
      buf = new Uint32Array(img.data.buffer);
      if (!changed && N) return;
      N = Math.round(Math.min(16000, Math.max(3500, (W * H) / 85)));
      fx = new Float32Array(N); fy = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
      tx = new Float32Array(N); ty = new Float32Array(N); dl = new Float32Array(N); br = new Float32Array(N);
      const r = rng(97);
      for (let i = 0; i < N; i++) {
        fx[i] = r() * W;
        fy[i] = r() * H;
        const a = r() * Math.PI * 2, sp = 4 + r() * 10;
        vx[i] = Math.cos(a) * sp;
        vy[i] = Math.sin(a) * sp;
      }
      cycleNo = -1;
    };

    const draw = (now: number) => {
      if (!img || !buf) return;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const c = still ? 0 : Math.floor(t / CYCLE);
      if (c !== cycleNo) {
        cycleNo = c;
        place(c);
      }
      const ph = still ? DRIFT + FORM + 1 : t - c * CYCLE;

      buf.fill(ground);
      const cw = canvas.width, ch = canvas.height;
      const dot = Math.max(1, Math.round(1.5 * dpr));
      const hx = W * 0.5, hy = H * 0.47, hw = W * 0.2, hh = Math.max(36, H * 0.07);
      for (let i = 0; i < N; i++) {
        // the dust: its own slow drift, plus a gentle shared current, wrapping at the edges
        if (!still) {
          const sx = Math.sin(fy[i] * 0.0045 + t * 0.35) * 9;
          const sy = Math.cos(fx[i] * 0.004 - t * 0.3) * 7;
          fx[i] += (vx[i] + sx) * dt;
          fy[i] += (vy[i] + sy) * dt;
          if (fx[i] < -10) fx[i] += W + 20;
          else if (fx[i] > W + 10) fx[i] -= W + 20;
          if (fy[i] < -10) fy[i] += H + 20;
          else if (fy[i] > H + 10) fy[i] -= H + 20;
        }
        let k = 0;
        if (dl[i] >= 0) {
          if (ph < DRIFT) k = 0;
          else if (ph < DRIFT + FORM) k = ease((ph - DRIFT - dl[i] * 1.4) / (FORM - 1.4));
          else if (ph < DRIFT + FORM + HOLD) k = 1;
          else k = 1 - ease((ph - DRIFT - FORM - HOLD - br[i] * 1.3) / (BREAK - 1.3));
        }
        let x = fx[i], y = fy[i];
        if (k > 0) {
          // held neurons breathe a little
          const jx = Math.sin(t * 1.3 + i) * 0.35, jy = Math.cos(t * 1.1 + i * 1.7) * 0.35;
          x += (tx[i] + jx - x) * k;
          y += (ty[i] + jy - y) * k;
        }
        const ex = (x - hx) / hw, ey = (y - hy) / hh;
        const col = shades[Math.min(5, Math.round(Math.exp(-(ex * ex + ey * ey)) * 5))];
        const px = Math.round(x * dpr), py = Math.round(y * dpr);
        if (px < 0 || py < 0 || px + dot > cw || py + dot > ch) continue;
        for (let yy = 0; yy < dot; yy++) {
          const row = (py + yy) * cw + px;
          for (let xx = 0; xx < dot; xx++) buf[row + xx] = col;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now: number) => {
      draw(now);
      raf = visible && !still ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    size();
    start();
    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="morph" aria-hidden />;
}
