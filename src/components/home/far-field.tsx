"use client";

import { useEffect, useRef } from "react";

/**
 * Behind the two statements: what goes through a mind, floating far off in the sage. Tiny windows with
 * a little moving scene in them (the sea, birds, a candle, a fish), small wishes and to-dos, a rule
 * written as code, a word being made out, brain signals running by. They sit at different depths,
 * most of them very far and faint, and come slowly nearer as you scroll. They appear as soon as the
 * opening has faded; they fade wherever the statements' words are, so those stay clear. Two canvases
 * held still behind both statements: pictures, put through the site's fine dither (WebGL, blue
 * noise), and their small words, see-through. Paused off screen; a still field for reduced motion.
 */

type Ctx = CanvasRenderingContext2D;
/** draws in a box w by h, white, at time t; n tells one of a kind from another; pictures go to c
 * (dithered), words to k (not) */
type Draw = (c: Ctx, k: Ctx, w: number, h: number, t: number, n: number) => void;

const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const alpha = (c: Ctx, a: number, f: () => void) => {
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  f();
  c.globalAlpha = was;
};

// rules a mind might set, written as code
const RULES = [
  ["if tired:", "  dim the lights"],
  ["if lost in thought:", "  hold my calls"],
  ["while reading:", "  turn the page"],
  ["if cold:", "  warm the room"],
  ["on 'remember this':", "  save(moment)"],
  ["if song == 'that one':", "  play(again)"],
];
const ACTIONS = ["Water the plants", "Text mum back", "Find my keys", "Order the usual", "Skip this song", "Take a photo", "Let the cat in", "Book the train"];
const INTENTS = ["feel rested", "want coffee", "slow down", "almost home", "look closer", "say yes", "go outside"];
const HEARD = ["the river was warm", "good morning", "left at the bridge", "a door closing", "she said tomorrow", "rain on the roof"];

/** how many letters are out by now: typed, held, then cleared */
const typed = (t: number, n: number, len: number, speed = 12) => {
  const span = len / speed + 4.5;
  return Math.min(len, Math.floor(((t + rand(n) * span) % span) * speed));
};
/** white, as strong as v */
const tone = (v: number) => `rgba(255,255,255,${clamp(v).toFixed(3)})`;
const fill = (c: Ctx, v: number, f: () => void) => {
  const was = c.fillStyle;
  c.fillStyle = tone(v);
  f();
  c.fillStyle = was;
};

const rule: Draw = (c, k, w, h, t, n) => {
  const src = RULES[n % RULES.length];
  let left = typed(t, n, src.join("").length), y = 22, x = 12;
  for (const l of src) {
    const s = l.slice(0, left);
    k.fillText(s, 12, y);
    x = 12 + k.measureText(s).width;
    left -= l.length;
    if (left <= 0) break;
    y += 18;
  }
  if (t % 1 < 0.55) k.fillRect(x + 2, Math.min(y, 40) - 9, 5, 11);
};

/** a to-do in a pill, its ring filling until it is done */
const action: Draw = (c, k, w, h, t, n) => {
  const p = ((t * 0.16 + rand(n)) % 1) * 1.35;
  c.beginPath();
  c.roundRect(0, 0, w, h, h / 2);
  fill(c, 0.1, () => c.fill());
  alpha(c, 0.6, () => c.stroke());
  c.save();
  c.clip();
  fill(c, 0.17, () => c.fillRect(0, 0, w * clamp(p), h));
  c.restore();
  k.beginPath();
  k.arc(15, h / 2, 4.5, 0, 7);
  alpha(k, 0.7, () => k.stroke());
  if (p >= 1) {
    k.beginPath();
    k.arc(15, h / 2, 2.6, 0, 7);
    k.fill();
  }
  k.fillText(ACTIONS[n % ACTIONS.length], 27, h / 2 + 4);
};

/** a wish: a quiet word with rings going out from it */
const intent: Draw = (c, k, w, h, t, n) => {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.22 + i / 3 + rand(n)) % 1;
    c.beginPath();
    c.arc(16, h / 2, 2 + p * 14, 0, 7);
    alpha(c, (1 - p) * 0.9, () => c.stroke());
  }
  k.beginPath();
  k.arc(16, h / 2, 2, 0, 7);
  k.fill();
  k.fillText(INTENTS[n % INTENTS.length], 38, h / 2 + 4);
};

/** a word being made out of the signal: letters settle one after another */
const heard: Draw = (c, k, w, h, t, n) => {
  const span = 6, at = t + rand(n) * span;
  const word = HEARD[Math.floor(at / span + n) % HEARD.length];
  const out = (at % span) * 9;
  let s = "";
  for (let i = 0; i < word.length; i++) {
    if (word[i] === " " || i < out - 6) s += word[i];
    else if (i < out) s += "abcdefghijklmnopqrstuvwxyz"[Math.floor(rand(i * 7 + Math.floor(t * 14)) * 26)];
  }
  k.fillText(s, 12, 24);
  for (let i = 0; i < 24; i++) {
    const l = 2 + 15 * Math.abs(Math.sin(i * 0.9 + t * 3 + n)) * rand(i * 3 + n);
    c.fillRect(12 + i * 6.4, h - 18 - l / 2, 2.4, l);
  }
};

const sound: Draw = (c, k, w, h, t, n) => {
  const m = 28, dx = (w - 24) / m;
  for (let i = 0; i < m; i++) {
    const s = Math.abs(Math.sin(i * 0.7 + t * 2.3 + n) * Math.sin(i * 0.23 - t * 1.1)) * (0.35 + 0.65 * rand(i + n));
    const l = 3 + s * (h - 20);
    c.fillRect(12 + i * dx, (h - l) / 2, 2.6, l);
  }
};

const eeg: Draw = (c, k, w, h, t, n) => {
  c.beginPath();
  for (let r = 0; r < 5; r++) {
    const y0 = (h * (r + 0.7)) / 5.4;
    for (let i = 0; i <= 60; i++) {
      const u = i / 60, s = u * 9 + t * 1.5 + r * 7.3 + n;
      const burst = Math.max(0, Math.sin(s * 0.45 + r)) ** 3;
      const v = Math.sin(s * 2.1) * 2.2 + Math.sin(s * 5.3 + r) * 1.6 + Math.sin(s * 11) * 4.6 * burst;
      c[i ? "lineTo" : "moveTo"](10 + u * (w - 20), y0 + v);
    }
  }
  c.stroke();
};

// the standard scalp positions, seen from above
const SCALP = [
  [0, 0], [-0.4, 0], [0.4, 0], [-0.8, 0], [0.8, 0], [0, -0.4], [0, 0.4], [-0.33, -0.42], [0.33, -0.42], [-0.65, -0.47],
  [0.65, -0.47], [-0.33, 0.42], [0.33, 0.42], [-0.65, 0.47], [0.65, 0.47], [-0.25, -0.77], [0.25, -0.77], [-0.25, 0.77], [0.25, 0.77],
];
const scalp: Draw = (c, k, w, h, t, n) => {
  const R = h * 0.42, x0 = w / 2, y0 = h / 2 + 2, a = t * 0.6 + n;
  c.beginPath();
  c.arc(x0, y0, R, 0, 7);
  c.moveTo(x0 - 6, y0 - R + 1);
  c.lineTo(x0, y0 - R - 6);
  c.lineTo(x0 + 6, y0 - R + 1);
  c.stroke();
  SCALP.forEach(([x, y]) => {
    const on = Math.exp(-((x - Math.cos(a) * 0.6) ** 2 + (y - Math.sin(a * 1.3) * 0.6) ** 2) * 4);
    c.beginPath();
    c.arc(x0 + x * R, y0 + y * R, 1.8 + on * 4.5, 0, 7);
    alpha(c, 0.5 + on * 0.5, () => c.fill());
  });
};

/* the little scenes: light and shade only, for the dither to draw */
const sky = (c: Ctx, w: number, h: number, up: number, down: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, tone(up));
  g.addColorStop(1, tone(down));
  const was = c.fillStyle;
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = was;
};
const ball = (c: Ctx, x: number, y: number, r: number, v: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tone(v));
  g.addColorStop(1, tone(0));
  const was = c.fillStyle;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = was;
};
/** takes light away: for things darker than what is behind them */
const cut = (c: Ctx, v: number, f: () => void) => {
  c.globalCompositeOperation = "destination-out";
  const a = c.globalAlpha;
  c.globalAlpha = v;
  f();
  c.globalAlpha = a;
  c.globalCompositeOperation = "source-over";
};

const sea: Draw = (c, k, w, h, t, n) => {
  const line = h * 0.56, sx = w * 0.62;
  sky(c, w, line, 0.08, 0.42);
  ball(c, sx, line, h * 0.55, 0.5);
  c.beginPath();
  c.arc(sx, line, h * 0.2, Math.PI, 0);
  c.fill();
  for (let r = 0; r < 9; r++) {
    const y = line + 3 + r * r * 0.5 + r * 2.2;
    for (let i = 0; i < 12; i++) {
      const x = ((rand(i * 7 + r * 13 + n) * w * 1.3 + t * (3 + r * 1.3) * (r % 2 ? 1 : -1)) % (w * 1.3) + w * 1.3) % (w * 1.3) - w * 0.15;
      const shine = Math.exp(-(((x - sx) / (12 + r * 5)) ** 2));
      fill(c, 0.22 + shine * 0.78, () => c.fillRect(x, y, 6 + r * 2.4, 1.1 + r * 0.16));
    }
  }
};

const birds: Draw = (c, k, w, h, t, n) => {
  sky(c, w, h, 0.36, 0.05);
  for (let l = 0; l < 2; l++) {
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, h * (0.78 + l * 0.1) - Math.sin(x * 0.035 + l * 2 + n + t * 0.05) * 8 - Math.sin(x * 0.09 + l) * 3);
    c.lineTo(w, h);
    fill(c, 0.35 + l * 0.35, () => c.fill());
  }
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const x = ((t * 9 + n * 20) % (w + 80)) - 30 - Math.abs(row) * 11, y = h * 0.36 + row * 6 + Math.sin(t * 0.8) * 4;
    const f = Math.sin(t * 7 + i) * 3.2;
    c.moveTo(x - 6, y - f);
    c.quadraticCurveTo(x - 2.5, y - 2, x, y);
    c.quadraticCurveTo(x + 2.5, y - 2, x + 6, y - f);
  }
  c.stroke();
};

const candle: Draw = (c, k, w, h, t, n) => {
  const x = w / 2, y = h * 0.56, f = Math.sin(t * 5 + n) * 0.5 + Math.sin(t * 11.3) * 0.3;
  ball(c, x, y - 12, h * (0.72 + f * 0.04), 0.55);
  fill(c, 0.55, () => c.fillRect(x - 8, y + 6, 16, h));
  c.beginPath();
  c.moveTo(x + f * 4, y - 30 - f * 2);
  c.bezierCurveTo(x + 10, y - 12, x + 8, y + 3, x, y + 3);
  c.bezierCurveTo(x - 8, y + 3, x - 10, y - 12, x + f * 4, y - 30 - f * 2);
  c.fill();
};

const fish: Draw = (c, k, w, h, t, n) => {
  sky(c, w, h, 0.34, 0.06);
  const p = t * 0.35 + n, x = w / 2 + Math.cos(p) * w * 0.28, y = h * 0.5 + Math.sin(p * 2) * h * 0.14, d = -Math.sin(p) >= 0 ? 1 : -1;
  const tail = Math.sin(t * 6) * 4;
  c.save();
  c.translate(x, y);
  c.scale(d, 1);
  c.beginPath();
  c.ellipse(0, 0, 17, 9, 0, 0, 7);
  c.moveTo(-14, 0);
  c.quadraticCurveTo(-24, -4, -31, -11 + tail);
  c.quadraticCurveTo(-25, 0, -31, 11 + tail);
  c.quadraticCurveTo(-24, 4, -14, 0);
  c.moveTo(4, -8);
  c.quadraticCurveTo(-4, -18, -11, -15);
  c.lineTo(-7, -6);
  c.fill();
  cut(c, 1, () => {
    c.beginPath();
    c.arc(10, -2, 1.7, 0, 7);
    c.fill();
  });
  c.restore();
  for (let i = 0; i < 5; i++) {
    const b = (t * 0.25 + i / 5) % 1;
    c.beginPath();
    c.arc(w * (0.2 + rand(i + n) * 0.6) + Math.sin(t * 2 + i) * 2, h * (1 - b), 1 + rand(i) * 1.6, 0, 7);
    alpha(c, 1 - b, () => c.stroke());
  }
};

const cup: Draw = (c, k, w, h, t, n) => {
  sky(c, w, h, 0.05, 0.3);
  const x = w / 2 - 4, y = h * 0.6;
  c.beginPath();
  for (let i = 0; i < 3; i++)
    for (let s = 0; s <= 12; s++) {
      const u = s / 12;
      c[s ? "lineTo" : "moveTo"](x - 11 + i * 11 + Math.sin(u * 5 - t * 1.8 + i * 1.7 + n) * 4 * u, y - 5 - u * h * 0.42);
    }
  alpha(c, 0.75, () => c.stroke());
  c.beginPath();
  c.moveTo(x - 21, y);
  c.lineTo(x + 21, y);
  c.quadraticCurveTo(x + 19, y + 27, x + 8, y + 28);
  c.lineTo(x - 8, y + 28);
  c.quadraticCurveTo(x - 19, y + 27, x - 21, y);
  c.fill();
  c.beginPath();
  c.arc(x + 23, y + 10, 6.5, -1.6, 1.9);
  c.stroke();
};

const rain: Draw = (c, k, w, h, t, n) => {
  sky(c, w, h, 0.3, 0.12);
  ball(c, w * 0.28, h * 0.3, h * 0.5, 0.4);
  c.beginPath();
  for (let i = 0; i < 34; i++) {
    const v = 46 + rand(i) * 40, y = ((rand(i * 3 + n) * h + t * v) % (h + 16)) - 10, x = rand(i * 11 + n) * (w + 12) - y * 0.12;
    c.moveTo(x, y);
    c.lineTo(x - 1.2, y + 8);
  }
  c.stroke();
};

type Kind = { w: number; h: number; name?: string; draw: Draw };
const win = (draw: Draw, name: string, w: number, h: number): Kind => ({ draw, name, w, h });
const act: Kind = { draw: action, w: 150, h: 28 }, wish: Kind = { draw: intent, w: 124, h: 34 };
const KINDS: Kind[] = [
  win(sea, "video", 170, 104),
  act,
  win(rule, "code", 172, 52),
  wish,
  win(heard, "text", 178, 64),
  win(fish, "video", 160, 100),
  act,
  win(eeg, "signal", 170, 92),
  wish,
  win(rule, "code", 172, 52),
  win(candle, "image", 96, 112),
  act,
  win(sound, "sound", 160, 46),
  win(birds, "video", 176, 100),
  wish,
  win(scalp, "cap", 112, 106),
  win(rule, "code", 172, 52),
  act,
  win(cup, "image", 108, 104),
  win(rain, "video", 160, 96),
];
const BAR = 18; // the little title strip

// the fine dither: each tone rounded to nothing, a faint dot or a clearer one, all see-through
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uS; uniform sampler2D uN; uniform vec2 uRes; uniform float uCell;
void main(){
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  float tone = texture2D(uS, (cell + 0.5) * uCell / uRes).a;
  float n = texture2D(uN, (cell + 0.5) / 64.0).r * 0.996;
  float lv = min(2.0, floor(tone * 2.0 + n));
  float a = lv < 0.5 ? 0.0 : lv < 1.5 ? 0.34 : 0.62;
  gl_FragColor = vec4(a);
}`;

const FAR = 0.2, NEAR = 0.92; // sizes at the far and near ends

type Item = { kind: Kind; x: number; y: number; d: number; n: number };

export function FarField({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const wordsRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current, canvas = ref.current, words = wordsRef.current, k = words?.getContext("2d");
    const source = document.createElement("canvas"), c = source.getContext("2d");
    const gl = canvas?.getContext("webgl", { antialias: false, premultipliedAlpha: true });
    if (!el || !canvas || !words || !k || !c || !gl) return; // the plain sage

    const prog = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const texture = (unit: number, wrapping: number) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrapping);
      return tex;
    };
    const sourceTex = texture(0, gl.CLAMP_TO_EDGE), noiseTex = texture(1, gl.REPEAT);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("uS"), 0);
    gl.uniform1i(u("uN"), 1);
    let gone = false, grained = false;
    const noise = new Image();
    noise.onload = () => {
      if (gone) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise);
      grained = true;
      draw(performance.now());
    };
    noise.src = "/plates/blue-noise.png";
    const dither = () => {
      if (!grained) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uCell"), Math.max(1, Math.round(dpr * 0.8))); // as fine as the screen allows
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const opening = document.querySelector<HTMLElement>(".tl-open");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const texts = [...el.querySelectorAll<HTMLElement>(".reveal p > span")];
    const mono = getComputedStyle(document.body).getPropertyValue("--font-plex-mono").trim() || "Consolas";
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, last = 0, depth = 0, items: Item[] = [];

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      source.width = words.width = canvas.width = Math.round(w * dpr);
      source.height = words.height = canvas.height = Math.round(h * dpr);
      if (Math.abs(w - W) < 2 && items.length) {
        H = h;
        return;
      }
      W = w;
      H = h;
      // spread over the window and a little past it, each new one where there is most room
      const count = W < 768 ? 16 : Math.round(Math.min(40, Math.max(24, (W * H) / 40000)));
      items = [];
      for (let i = 0; i < count; i++) {
        let best = [0, 0], room = -1;
        for (let k = 0; k < 24; k++) {
          const x = rand(i * 31 + k * 7.7) * 1.12 - 0.56, y = rand(i * 17 + k * 3.3 + 50) * 1.06 - 0.53;
          let near = 9;
          for (const o of items) near = Math.min(near, Math.hypot((x - o.x) * W, (y - o.y) * H * 1.25) / W);
          if (near > room) {
            room = near;
            best = [x, y];
          }
        }
        items.push({
          kind: KINDS[i % KINDS.length],
          x: best[0],
          y: best[1],
          d: (i * 0.618034) % 1, // depths spread evenly
          n: i,
        });
      }
    };

    const draw = (now: number) => {
      const t = still ? 2.4 : now / 1000;
      const b = el.getBoundingClientRect(), top = canvas.getBoundingClientRect();
      // the scroll carries the field nearer; it follows a touch behind, so it glides
      const to = clamp((window.innerHeight - b.top) / (b.height + window.innerHeight)) * 1.15;
      depth = still || Math.abs(to - depth) > 0.5 ? to : depth + (to - depth) * 0.09;
      const boxes = texts.map((s) => s.getBoundingClientRect()).filter((r) => r.bottom > -80 && r.top < window.innerHeight + 80);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.clearRect(0, 0, words.width, words.height);
      // how far the opening has faded (as --out in transitions.tsx): they come as it goes
      const since = opening ? window.scrollY / (opening.offsetHeight * 0.85) - 0.86 : 1;
      c.fillStyle = c.strokeStyle = k.fillStyle = k.strokeStyle = "#ffffff";
      c.lineJoin = "round";
      for (const o of items.map((i) => ({ ...i, z: (i.d + depth + (still ? 0 : t * 0.0045)) % 1 })).sort((p, q) => p.z - q.z)) {
        const s = FAR * (NEAR / FAR) ** o.z; // even steps of scroll, even steps of distance
        const bar = o.kind.name ? BAR : 0, w = o.kind.w, h = o.kind.h + bar;
        const spread = 0.8 + 0.32 * o.z;
        const x = W / 2 + o.x * W * spread + Math.sin(t * 0.17 + o.n) * 5 * s;
        const y = H / 2 + o.y * H * spread + Math.cos(t * 0.21 + o.n * 2) * 5 * s;
        let a = smooth(0, 0.14, o.z) * (1 - smooth(0.84, 1, o.z)) * (0.42 + 0.5 * o.z);
        a *= smooth(0, 0.16, since - rand(o.n * 3.7) * 0.12); // a moment apart
        const l = x - (w * s) / 2, r = l + w * s, u = y - (h * s) / 2, d = u + h * s;
        if (r < 0 || l > W || d < 0 || u > H || a < 0.01) continue;
        // clear of the words, and of the header
        for (const q of boxes) {
          const dx = Math.max(q.left - top.left - r, l - (q.right - top.left), 0);
          const dy = Math.max(q.top - top.top - d, u - (q.bottom - top.top), 0);
          a *= smooth(8, 80, Math.hypot(dx, dy * 1.3));
        }
        a *= smooth(70, 130, u + top.top);
        if (a < 0.01) continue;
        for (const q of [c, k]) {
          q.setTransform(dpr * s, 0, 0, dpr * s, dpr * l, dpr * u);
          q.font = `11px ${mono}, monospace`;
          q.lineWidth = Math.max(1.2, 0.8 / s);
        }
        c.globalAlpha = a;
        k.globalAlpha = a * 0.92; // the words, see-through too
        if (bar) {
          c.beginPath();
          c.roundRect(0, 0, w, h, 7);
          // the pane: light pooling toward one corner
          const pane = c.createLinearGradient(w * 0.1, 0, w, h);
          pane.addColorStop(0, tone(0.05));
          pane.addColorStop(1, tone(o.kind.draw === rule || o.kind.draw === heard ? 0.12 : 0.26)); // clearer under words
          c.fillStyle = pane;
          c.fill();
          c.fillStyle = "#ffffff";
          alpha(c, 0.7, () => c.stroke());
          k.font = `9px ${mono}, monospace`;
          alpha(k, 0.8, () => k.fillText(o.kind.name!, 10, 12.5));
          k.font = `11px ${mono}, monospace`;
          c.save();
          c.beginPath();
          c.roundRect(0, BAR, w, o.kind.h, [0, 0, 7, 7]);
          c.clip();
          c.translate(0, BAR);
          k.translate(0, BAR);
        }
        o.kind.draw(c, k, w, o.kind.h, t, o.n);
        if (bar) c.restore();
      }
      c.globalAlpha = 1;
      dither();
    };

    const loop = (now: number) => {
      // thirty times a second is plenty for things this small
      if (now - last > 30) {
        last = now;
        draw(now);
      }
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !still;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      gl.deleteTexture(sourceTex);
      gl.deleteTexture(noiseTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      visible = false;
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={wrap} className="far">
      <div className="far-field" aria-hidden>
        <canvas ref={ref} />
        <canvas ref={wordsRef} />
      </div>
      {children}
    </div>
  );
}
