"use client";

import { useEffect, useRef } from "react";
import { began, kept, useRevived, whenReady } from "@/lib/kept";

/**
 * The opening's animation: liquid light. Drops of it float over the frame, wobbling, merging and
 * pulling apart; they slide together into cell bodies, and dendrites and axons grow out of them as
 * liquid threads, a bead at each tip; light runs down the threads while the neurons hold; then the
 * threads draw back, the bodies swell into drops and float off, and the next of five patterns
 * forms (two to seven neurons, shuffled). WebGL2: soft points add up into a field (they merge as
 * liquid does), its edge is the liquid's surface, and a last pass lights it and turns the light into
 * the brain scans' fine dither, white and light green on the sage. Paused off screen; the
 * formed neurons, still, for reduced motion; the plain ground without WebGL2.
 */

const FLOAT = 3.4; // seconds the drops float before they gather
const FORM = 5; // seconds to gather and grow
const HOLD = 4.2; // seconds the neurons hold
const BACK = 4.6; // seconds to draw back into drops
const CYCLE = FLOAT + FORM + HOLD + BACK;
const STEP = 1.7; // css px between points along a thread
const PER_DROP = 190; // points that make up one drop
const SOFT = 0.34; // how soft each is, as a share of the drop: softer, and neighbours reach for each other sooner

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

/** points of a pattern: place, distance from the cell body, softness, strength, which neuron */
type Pts = { x: number[]; y: number[]; d: number[]; s: number[]; a: number[]; n: number[] };
const ROOT = Math.sqrt(2 * Math.PI);

function put(P: Pts, x: number, y: number, d: number, w: number, n: number, q: number) {
  const s = (1.5 + 0.8 * w) * q;
  P.x.push(x);
  P.y.push(y);
  P.d.push(d);
  P.s.push(s);
  P.a.push((1.3 * STEP) / (ROOT * s)); // so a line of them reaches the same height whatever its width
  P.n.push(n);
}

/** a thread: a gently wandering line that tapers, and may fork at its end */
function branch(P: Pts, r: Rand, n: number, q: number, x: number, y: number, ang: number, len: number, w0: number, depth: number, d0: number) {
  const m = Math.max(2, Math.round(len / STEP));
  let bend = (r() - 0.5) * 0.04;
  for (let i = 0; i < m; i++) {
    bend += (r() - 0.5) * 0.012;
    bend *= 0.96;
    ang += bend;
    x += Math.cos(ang) * STEP;
    y += Math.sin(ang) * STEP;
    put(P, x, y, d0 + i * STEP, w0 * (1 - (0.45 * i) / m) + 4.5 * Math.exp(-(d0 + i * STEP) / (15 * q)), n, q);
  }
  if (depth > 0) {
    const forks = r() < 0.25 ? 3 : 2;
    for (let b = 0; b < forks; b++) {
      const spread = (b - (forks - 1) / 2) * (0.5 + r() * 0.4);
      branch(P, r, n, q, x, y, ang + spread, len * (0.6 + r() * 0.25), w0 * 0.66, depth - 1, d0 + len);
    }
  }
}

/** a rounded body: the cell body, or a bouton at a thread's end */
function body(P: Pts, n: number, cx: number, cy: number, rad: number, d: number) {
  const m = Math.max(6, Math.round((rad * rad) / 7));
  const s = Math.max(1.6, rad * 0.3);
  const a = 1.5 / (2 * Math.PI * s * s * (m / (Math.PI * rad * rad)));
  for (let i = 0; i < m; i++) {
    const t = i * 2.39996, l = rad * 0.9 * Math.sqrt((i + 0.5) / m);
    P.x.push(cx + Math.cos(t) * l);
    P.y.push(cy + Math.sin(t) * l);
    P.d.push(d);
    P.s.push(s);
    P.a.push(a);
    P.n.push(n);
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

type Soma = { x: number; y: number; r: number; far: number };

/** one of the patterns, drawn afresh each time (its own seed) */
function neurons(W: number, H: number, seed: number, pattern: Cell[]): { P: Pts; somata: Soma[] } {
  const r = rng(seed);
  const P: Pts = { x: [], y: [], d: [], s: [], a: [], n: [] };
  const s = Math.min(W, H);
  const q = Math.min(1.25, Math.max(0.62, s / 820)); // thread thickness follows the frame
  const tall = H > W * 1.1;
  const somata: Soma[] = pattern.map(({ u, v, size }) => {
    const [a, b] = tall ? [v, u] : [u, v]; // a tall frame: the layout turned
    return {
      x: (a + (r() - 0.5) * 0.06) * W,
      y: (b + (r() - 0.5) * 0.06) * H,
      r: s * (0.019 + r() * 0.006) * size * (tall ? 0.95 : 1),
      far: 1,
    };
  });
  somata.forEach((o, i) => {
    const z = pattern[i].size * (tall ? 0.85 : 1);
    const wz = Math.sqrt(z);
    const apical = -Math.PI / 2 + (r() - 0.5) * 1.2; // the main dendrite, roughly upward
    body(P, i, o.x, o.y, o.r, 0);
    branch(P, r, i, q, o.x, o.y, apical, s * (0.13 + r() * 0.06) * z, 4.6 * wz, 2, 0);
    const nd = 5 + Math.floor(r() * 2);
    for (let k = 0; k < nd; k++) {
      const a = apical + Math.PI * 0.35 + (k / nd) * Math.PI * 1.3 + (r() - 0.5) * 0.3;
      branch(P, r, i, q, o.x, o.y, a, s * (0.065 + r() * 0.06) * z, 3.6 * wz, 2, 0);
    }
    // the axon: long, toward its neuron, ending in a few short threads with boutons
    const to = pattern[i].to;
    let ang: number, len: number;
    if (to !== undefined) {
      ang = Math.atan2(somata[to].y - o.y, somata[to].x - o.x) + (r() - 0.5) * 0.5;
      len = Math.hypot(somata[to].x - o.x, somata[to].y - o.y) * (0.6 + r() * 0.2);
    } else {
      const d = pattern[i].dir ?? 0;
      ang = (tall ? Math.PI / 2 - d : d) + (r() - 0.5) * 0.4;
      len = s * 0.45 * z;
    }
    let x = o.x, y = o.y, bend = 0;
    const m = Math.round(len / STEP);
    for (let k = 0; k < m; k++) {
      bend += (r() - 0.5) * 0.006;
      bend *= 0.985;
      ang += bend;
      x += Math.cos(ang) * STEP;
      y += Math.sin(ang) * STEP;
      put(P, x, y, k * STEP, (2.3 + 5 * Math.exp(-k / 11)) * wz, i, q); // the hillock tapers into the axon
    }
    const nt = 3 + Math.floor(r() * 2);
    for (let k = 0; k < nt; k++) {
      const a = ang + (k - (nt - 1) / 2) * 0.5 + (r() - 0.5) * 0.2;
      const tl = s * (0.035 + r() * 0.035) * wz;
      branch(P, r, i, q, x, y, a, tl, 1.6, 0, len);
      body(P, i, x + Math.cos(a) * tl, y + Math.sin(a) * tl, 5 * q * wz, len + tl);
    }
  });
  for (let i = 0; i < P.d.length; i++) somata[P.n[i]].far = Math.max(somata[P.n[i]].far, P.d[i]);
  return { P, somata };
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

const step01 = (a: number, b: number, v: number) => ease((v - a) / (b - a));

// soft points, added up: red is the field, green the light carried through it
const POINT_V = `#version 300 es
layout(location=0) in vec4 aP; layout(location=1) in float aG;
uniform vec2 uSize; out vec2 vA;
void main(){
  gl_Position = vec4(aP.x / uSize.x * 2.0 - 1.0, 1.0 - aP.y / uSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = aP.z * 6.0;
  vA = vec2(aP.w, aG);
}`;
const POINT_F = `#version 300 es
precision highp float; in vec2 vA; out vec4 o;
void main(){
  vec2 d = (gl_PointCoord - 0.5) * 6.0;
  float g = max(0.0, exp(-0.5 * dot(d, d)) - 0.0111) * vA.x;
  o = vec4(g, g * vA.y, 0.0, 1.0);
}`;
const QUAD_V = `#version 300 es
layout(location=0) in vec2 aQ; out vec2 vU;
void main(){ vU = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
// the liquid's shape, blurred: its roundness, and the light it spills around it
const BLUR_F = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uFirst;
float get(vec2 u){ float v = texture(uT, u).r; return uFirst > 0.5 ? smoothstep(0.4, 0.62, v) : v; }
void main(){
  float s = 0.0, w = 0.0;
  for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.0); s += get(vU + uD * float(i)) * k; w += k; }
  o = vec4(s / w);
}`;
const LIGHT_F = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uF; uniform sampler2D uB; uniform sampler2D uN; uniform vec2 uSize; uniform float uT; uniform vec2 uRes; uniform float uCell; uniform vec3 uGround; uniform vec3 uMid;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float flow(vec2 p){ return noise(p) * 0.6 + noise(p * 2.1 + 5.3) * 0.28 + noise(p * 4.3 + 9.1) * 0.12; }
void main(){
  // one shade for each fine pixel of the dither
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 vU = min((cell + 0.5) * uCell / uRes, vec2(1.0));
  vec2 px = vec2(vU.x, 1.0 - vU.y) * uSize;
  vec4 F = texture(uF, vU);
  float f = F.r;
  float inside = smoothstep(0.46, 0.54, f);
  float halo = texture(uB, vU).r;

  // currents inside the liquid
  vec2 q = px / 120.0;
  vec2 warp = vec2(flow(q + vec2(0.0, uT * 0.13)), flow(q + vec2(4.7, -uT * 0.11)));
  float n = flow(q * 1.3 + warp * 2.4 + uT * 0.05);
  float ridge = 1.0 - abs(2.0 * flow(q * 1.9 + warp * 3.0 - uT * 0.07) - 1.0);

  // the surface: rounded by its blurred shape and its own field, rippled a little by the currents
  vec2 e = vec2(1.5) / uSize;
  #define HT(u) (texture(uB, u).r * 1.5 + min(texture(uF, u).r, 1.6) * 0.55)
  vec2 g = vec2(HT(vU + vec2(e.x, 0)) - HT(vU - vec2(e.x, 0)), HT(vU + vec2(0, e.y)) - HT(vU - vec2(0, e.y)));
  vec3 nrm = normalize(vec3(-g * 5.0 + (warp - 0.5) * 0.22, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.65, 0.75));
  float lit = dot(nrm.xy, L.xy);
  float rim = 1.0 - nrm.z;
  float spec = pow(max(dot(reflect(-L, nrm), vec3(0, 0, 1)), 0.0), 26.0);

  float pulse = f > 0.01 ? clamp(F.g / f, 0.0, 1.0) : 0.0;
  // how much light each spot gives: a translucent body, brighter toward the light and round its edge,
  // bright currents, glints, and the light passing down the threads
  float glow = 0.26 + 0.2 * smoothstep(0.32, 0.68, n);
  glow += 0.62 * smoothstep(0.03, 0.5, lit) + 0.22 * smoothstep(0.25, 0.8, rim);
  glow -= 0.16 * smoothstep(0.05, 0.5, -lit);
  glow += 0.6 * smoothstep(0.84, 1.0, ridge) * smoothstep(0.3, 0.9, halo);
  glow = max(glow, max(clamp(spec, 0.0, 1.0), pulse * 0.95));
  // a little of it spills onto the ground around
  float spill = texture(uB, vU + vec2(-6.0, 8.0) / uSize).r;
  float around = 0.15 * spill + 0.1 * halo + 0.4 * clamp(F.g * 1.2, 0.0, 1.0);
  glow = mix(around, clamp(glow, 0.14, 1.0), inside);
  // a clearing behind the headline, so it reads
  vec2 h = (px - uSize * vec2(0.5, 0.485)) / (uSize.x < 768.0 ? vec2(205.0, 98.0) : vec2(clamp(uSize.x * 0.24, 165.0, 250.0), 78.0));
  glow *= 1.0 - 0.97 * exp(-pow(dot(h, h), 1.6));
  glow *= 0.03 + 0.97 * smoothstep(58.0, 120.0, px.y);   // and under the header, white on white
  glow *= 1.0 - 0.97 * smoothstep(uSize.y - 112.0, uSize.y - 66.0, px.y);   // and behind the line along the foot

  // the fine dither of the brain scans, turned round: the light rounded to sage, light green or
  // white against blue noise, so the grain is even and stays still while the liquid moves
  // smooth light, no dither: the panel's colour, through its paler tint, to white
  float lv = clamp((glow - 0.03) * 1.06, 0.0, 1.0);
  o = vec4(lv < 0.5 ? mix(uGround, uMid, lv * 2.0) : mix(uMid, vec3(1.0), lv * 2.0 - 1.0), 1.0);
}`;

type Drop = { hx: number; hy: number; r: number; p: number[]; soma: number };

export function Morph() {
  const ref = useRef<HTMLCanvasElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) return; // the plain ground
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const make = (vs: string, fs: string) => {
      const prog = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
      const at = new Map<string, WebGLUniformLocation | null>();
      return {
        prog,
        u: (n: string) => {
          if (!at.has(n)) at.set(n, gl.getUniformLocation(prog, n));
          return at.get(n)!;
        },
      };
    };
    let points: ReturnType<typeof make>, blur: ReturnType<typeof make>, light: ReturnType<typeof make>;
    try {
      points = make(POINT_V, POINT_F);
      blur = make(QUAD_V, BLUR_F);
      light = make(QUAD_V, LIGHT_F);
    } catch (e) {
      console.error(e);
      return;
    }

    const quadBuf = gl.createBuffer(), quad = gl.createVertexArray();
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ptBuf = gl.createBuffer(), pt = gl.createVertexArray();
    gl.bindVertexArray(pt);
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);

    const target = () => {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      let w = 0, h = 0;
      return {
        tex,
        fbo,
        size: () => [w, h] as const,
        fit: (nw: number, nh: number) => {
          w = nw;
          h = nh;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
          for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
          for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        },
      };
    };
    const field = target(), b1 = target(), b2 = target();

    // the dither's threshold pattern
    const grain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([128]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const noise = kept("/plates/blue-noise.png");
    const onNoise = () => {
      if (gone) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, grain);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, noise);
      grained = true;
      draw(performance.now());
      canvas.dataset.on = "1";
    };
    whenReady(noise, onNoise);

    let W = 0, H = 0, cell = 2, grained = false;
    let data = new Float32Array(0);
    let drops: Drop[] = [];
    let P: Pts | null = null, somata: Soma[] = [];
    let stride = 1, cycleNo = -1;
    let raf = 0, visible = true, gone = false;
    const t0 = began("morph", 1200);

    /** where a drop floats at time t: its own slow wandering, kept off the headline */
    const floatAt = (d: Drop, t: number): [number, number] => {
      const [a, b, c, e] = d.p;
      let x = d.hx + W * 0.085 * Math.sin(t * 0.33 + a) + W * 0.045 * Math.sin(t * 0.56 + b);
      let y = d.hy + H * 0.11 * Math.sin(t * 0.38 + c) + H * 0.05 * Math.cos(t * 0.6 + e);
      const ex = (x - W * 0.5) / (W * 0.27), ey = (y - H * 0.485) / (H * 0.2);
      const push = 0.9 * Math.exp(-(ex * ex + ey * ey) * 1.1);
      const l = Math.hypot(ex, ey) || 1;
      x += (ex / l) * push * W * 0.2;
      y += (ey / l) * push * H * 0.2;
      return [x, y];
    };

    const grow = (cycle: number) => neurons(W, H, 1 + cycle * 101, PATTERNS[patternFor(cycle)]);
    let ahead: { cycle: number; set: ReturnType<typeof grow> } | null = null;

    /** the next neurons, and which drops gather into which of them */
    const place = (cycle: number) => {
      const set = ahead?.cycle === cycle ? ahead.set : grow(cycle);
      ahead = null;
      // the next pattern is grown while nothing else is going on, not at the moment it is needed
      const then = () => {
        if (!gone && cycleNo === cycle) ahead = { cycle: cycle + 1, set: grow(cycle + 1) };
      };
      if ("requestIdleCallback" in window) requestIdleCallback(then, { timeout: 4000 });
      else setTimeout(then, 1500);
      P = set.P;
      somata = set.somata;
      stride = Math.max(1, P.x.length / 9500);
      const at = (cycle * CYCLE) + FLOAT;
      const free = drops.map((_, i) => i).sort((a, b) => drops[b].r - drops[a].r);
      drops.forEach((d) => (d.soma = -1));
      const near = (s: Soma) => {
        let best = 0, bd = Infinity;
        free.forEach((i, k) => {
          const [x, y] = floatAt(drops[i], at);
          const dd = Math.hypot(x - s.x, y - s.y);
          if (dd < bd) {
            bd = dd;
            best = k;
          }
        });
        return best;
      };
      // each body gets its nearest drop, then a second where drops are left; a few stay afloat
      const keep = Math.min(3, Math.max(0, drops.length - somata.length));
      somata.forEach((s, i) => {
        if (free.length) drops[free.splice(near(s), 1)[0]].soma = i;
      });
      for (let i = 0; free.length > keep; i = (i + 1) % somata.length) drops[free.splice(near(somata[i]), 1)[0]].soma = i;
    };

    let tone = [31 / 255, 138 / 255, 104 / 255];
    const size = () => {
      const bg = getComputedStyle(canvas.parentElement ?? canvas).backgroundColor.match(/[\d.]+/g);
      if (bg) tone = bg.slice(0, 3).map((v) => Number(v) / 255); // its panel's colour
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const home = canvas.parentElement ?? canvas;
      const w = Math.max(1, home.clientWidth), h = Math.max(1, home.clientHeight);
      cell = Math.max(1, Math.round(1.6 * dpr)); // a fine pixel: about 1.6 css px, always whole screen pixels
      // one pixel of the canvas to a dot; the page scales it up by whole screen pixels
      canvas.width = Math.ceil((w * dpr) / cell);
      canvas.height = Math.ceil((h * dpr) / cell);
      canvas.style.width = `${(canvas.width * cell) / dpr}px`;
      canvas.style.height = `${(canvas.height * cell) / dpr}px`;
      if (w === W && h === H) return;
      W = w;
      H = h;
      field.fit(W, H);
      b1.fit(Math.ceil(W / 3), Math.ceil(H / 3));
      b2.fit(Math.ceil(W / 3), Math.ceil(H / 3));
      // the drops: homes spread over the frame, off the headline
      const r = rng(41), s = Math.min(W, H);
      const n = Math.round(Math.min(15, Math.max(10, (W * H) / 85000)));
      drops = [];
      for (let tries = 0; drops.length < n && tries < 4000; tries++) {
        const x = (0.06 + r() * 0.88) * W, y = (0.08 + r() * 0.84) * H;
        if (Math.hypot((x - W / 2) / (W * 0.3), (y - H * 0.485) / (H * 0.24)) < 1) continue;
        const gap = s * 0.2 * (1 - tries / 4000);
        if (drops.some((d) => Math.hypot(d.hx - x, d.hy - y) < gap)) continue;
        drops.push({ hx: x, hy: y, r: s * (0.042 + 0.062 * r() ** 1.3), p: [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3], soma: -1 });
      }
      data = new Float32Array((9600 + drops.length * PER_DROP) * 5);
      cycleNo = -1;
      ahead = null;
    };

    const fill = (t: number): number => {
      const c = Math.floor(t / CYCLE);
      if (c !== cycleNo) {
        cycleNo = c;
        place(c);
      }
      const ph = t - c * CYCLE;
      const back = ph - FLOAT - FORM - HOLD; // seconds into drawing back
      const gather = step01(FLOAT, FLOAT + FORM * 0.42, ph) * (1 - step01(BACK * 0.5, BACK, back));
      const grown = step01(FLOAT + FORM * 0.3, FLOAT + FORM, ph) * (1 - step01(0, BACK * 0.62, back));
      const solid = step01(FLOAT + FORM * 0.2, FLOAT + FORM * 0.45, ph) * (1 - step01(BACK * 0.5, BACK * 0.72, back));
      const held = ph - FLOAT - FORM * 0.86; // the light starts as the last threads arrive
      let k = 0;
      const add = (x: number, y: number, s: number, a: number, g: number) => {
        data[k++] = x;
        data[k++] = y;
        data[k++] = s;
        data[k++] = a;
        data[k++] = g;
      };

      for (const d of drops) {
        let [cx, cy] = floatAt(d, t);
        let z = 1;
        if (d.soma >= 0 && gather > 0) {
          const s = somata[d.soma];
          cx += (s.x - cx) * gather;
          cy += (s.y - cy) * gather;
          z = 1 - gather * (1 - Math.min(1, (s.r * 0.6) / d.r)); // it pours itself into the threads
        }
        const R = d.r * z, sg = R * SOFT;
        const a = 1.7 / (2 * Math.PI * SOFT * SOFT * (PER_DROP / Math.PI));
        const [p1, p2, p3] = d.p;
        for (let i = 0; i < PER_DROP; i++) {
          const th = i * 2.39996 + t * 0.12;
          const l = R * Math.sqrt((i + 0.5) / PER_DROP) * (1 + 0.17 * Math.sin(2 * th + t * 1.1 + p1) + 0.1 * Math.sin(3 * th - t * 0.9 + p2) + 0.03 * Math.sin(4 * th + t * 1.3 + p3));
          add(cx + Math.cos(th) * l, cy + Math.sin(th) * l, sg, a, 0);
        }
      }

      if (P && solid > 0) {
        for (let j = 0; j < P.x.length; j += stride) {
          const i = Math.floor(j);
          const far = somata[P.n[i]].far;
          const lead = grown * (far + 46) - P.d[i]; // how far the thread has grown past this point
          if (lead <= 0) continue;
          const on = Math.min(1, lead / 20);
          const bead = grown < 1 ? Math.exp(-(((lead - 14) / 13) ** 2)) : 0; // the bead at a growing tip
          const loose = Math.min(1, P.d[i] / 260);
          const x = P.x[i] + Math.sin(t * 0.9 + P.y[i] * 0.011) * 3.2 * loose;
          const y = P.y[i] + Math.cos(t * 0.75 + P.x[i] * 0.01) * 2.8 * loose;
          let g = 0;
          if (held > 0 && back < 0) {
            for (const start of [0, 1.7]) {
              const at = (held - start) * (far / 1.9);
              if (at > -60) g += Math.exp(-(((P.d[i] - at) / 30) ** 2));
            }
          }
          // the liquid moves: soft bulges run along the threads, and the light swells them as it passes
          const bulge = P.d[i] > 0 ? 0.2 * Math.sin(P.d[i] * 0.052 - t * 2.6 + P.n[i] * 2) : 0;
          const s = P.s[i] * (1 + 0.8 * bead + bulge + 0.5 * Math.min(1, g));
          add(x, y, s, P.a[i] * stride * on * solid * (1 + 0.5 * bead), Math.min(1, g));
        }
      }
      return k / 5;
    };

    const draw = (now: number) => {
      if (gone || !W || !grained) return;
      const t = still ? FLOAT + FORM + 1.2 : (now - t0) / 1000;
      const count = fill(t);
      // 1: the field
      gl.bindFramebuffer(gl.FRAMEBUFFER, field.fbo);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(points.prog);
      gl.uniform2f(points.u("uSize"), W, H);
      gl.bindVertexArray(pt);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 5), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
      // 2: its shape, blurred, across then down
      gl.bindVertexArray(quad);
      gl.useProgram(blur.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(blur.u("uT"), 0);
      const [bw, bh] = b1.size();
      gl.viewport(0, 0, bw, bh);
      for (const [to, from, dx, dy, first] of [
        [b1, field, 1 / bw, 0, 1],
        [b2, b1, 0, 1 / bh, 0],
      ] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
        gl.bindTexture(gl.TEXTURE_2D, from.tex);
        gl.uniform2f(blur.u("uD"), dx, dy);
        gl.uniform1f(blur.u("uFirst"), first);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      // 3: the light
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(light.prog);
      gl.bindTexture(gl.TEXTURE_2D, field.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b2.tex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, grain);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(light.u("uN"), 2);
      gl.uniform2f(light.u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(light.u("uCell"), 1);
      gl.uniform3f(light.u("uGround"), tone[0], tone[1], tone[2]);
      gl.uniform3f(light.u("uMid"), tone[0] * 0.48 + 0.52, tone[1] * 0.48 + 0.52, tone[2] * 0.48 + 0.52);
      gl.uniform1i(light.u("uF"), 0);
      gl.uniform1i(light.u("uB"), 1);
      gl.uniform2f(light.u("uSize"), W, H);
      gl.uniform1f(light.u("uT"), t % 3600);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let last = 0;
    const loop = (now: number) => {
      // sixty times a second at most, whatever the screen's rate
      if (now - last > 12) {
        last = now;
        draw(now);
      }
      raf = visible && !still && !gone ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && !still) raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(canvas.parentElement ?? canvas);
    const recolour = () => {
      size(); // reads its panel's colour again; the drops stay where they are
      draw(performance.now());
    };
    window.addEventListener("brandchange", recolour);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("brandchange", recolour);
      io.disconnect();
      for (const x of [field, b1, b2]) {
        gl.deleteTexture(x.tex);
        gl.deleteFramebuffer(x.fbo);
      }
      for (const x of [points, blur, light]) gl.deleteProgram(x.prog);
      gl.deleteTexture(grain);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(ptBuf);
      gl.deleteVertexArray(quad);
      gl.deleteVertexArray(pt);
    };
  }, [revived]);

  return <canvas ref={ref} className="morph" aria-hidden />;
}
