"use client";

import { useEffect, useRef } from "react";
import { kept, useRevived, whenReady } from "@/lib/kept";

/**
 * Behind the two statements: what goes through a mind, scattered far off in the sage. Short clips of
 * real things (a candle, the sea, a cat, a hummingbird; public domain or CC0, see CREDITS.md), and here and
 * there a wish, a to-do or a passing word in changing typefaces, a rule written as code, a wave
 * rippling in its place, a song playing. They sit at different depths, most of them very far and faint, and come
 * slowly nearer as you scroll; each time one comes round again it is something new. They appear as
 * soon as the opening has faded; they fade wherever the statements' words are, so those stay clear.
 * Two canvases held still behind both statements: pictures, put through the site's fine dither
 * (WebGL, blue noise), and words and lines, see-through. Paused off screen; a still field for
 * reduced motion.
 */

type Ctx = CanvasRenderingContext2D;
/** draws in a box w by h, white, at time t; n tells one of a kind from another; pictures go to c
 * (dithered), words and lines to k (not); m counts through its list, so no two alike show at once */
type Draw = (c: Ctx, k: Ctx, w: number, h: number, t: number, n: number, m: number) => void;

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

const RULES = [
  ["if tired:", "  dim the lights"],
  ["if lost in thought:", "  hold my calls"],
  ["while reading:", "  turn the page"],
  ["if cold:", "  warm the room"],
  ["on 'remember this':", "  save(moment)"],
  ["if song == 'that one':", "  play(again)"],
];
const ACTIONS = ["Water the plants", "Text mum back", "Find my keys", "Order the usual", "Skip this song", "Take a photo", "Let the cat in", "Book the train"];
const WISHES = ["feel rested", "slow down", "almost home", "look closer", "say yes", "go outside", "remember this", "stay a while"];
const WORDS = ["the smell of rain", "where did I park", "that song again", "she said tomorrow", "left at the bridge", "what was her name", "a door closing", "half past six"];
// the clips: frames stacked in one tall picture (scratchpad clips.py), looping as a GIF does
const CLIP = { w: 112, h: 72, frames: 30, fps: 10 };
const CLIPS = ["candle", "sea", "cat", "latte", "fish", "tram", "bee", "puddle", "window", "hummingbird", "fire", "city", "kittens", "coffee", "birds", "monarch", "cardinal"];

type Faces = { sans: string; mono: string; serif: string; hand: string };
let faces: Faces = { sans: "sans-serif", mono: "monospace", serif: "serif", hand: "cursive" };
const clips = new Map<string, HTMLCanvasElement>();

/** white, as strong as v */
const tone = (v: number) => `rgba(255,255,255,${clamp(v).toFixed(3)})`;
const fill = (c: Ctx, v: number, f: () => void) => {
  const was = c.fillStyle;
  c.fillStyle = tone(v);
  f();
  c.fillStyle = was;
};

/** a loose word: it stays a while, then gives way to another, in another face */
const words = (list: string[], looks: ((f: Faces) => string)[], span: number): Draw => (c, k, w, h, t, n, m) => {
  const at = t / span + rand(n), i = Math.floor(at), p = at - i;
  k.font = looks[Math.floor(rand(n * 3.3 + i) * looks.length)](faces);
  k.textAlign = "center";
  alpha(k, smooth(0, 0.1, p) * (1 - smooth(0.9, 1, p)), () => k.fillText(list[(m * 3 + i) % list.length], w / 2, h / 2 + 6));
  k.textAlign = "left";
};
const wish = words(WISHES, [(f) => `italic 24px ${f.serif}`, (f) => `italic 24px ${f.serif}`, (f) => `22px ${f.hand}`], 8);
const word = words(WORDS, [(f) => `19px ${f.serif}`, (f) => `15px ${f.sans}`, (f) => `italic 20px ${f.serif}`, (f) => `13px ${f.mono}`], 7);

/** a rule, typed out as code */
const rule: Draw = (c, k, w, h, t, n, m) => {
  const src = RULES[m % RULES.length], len = src.join("").length, span = len / 12 + 5;
  let left = Math.min(len, Math.floor(((t + rand(n) * span) % span) * 12)), y = 14, x = 2;
  k.font = `13px ${faces.mono}`;
  for (const l of src) {
    const s = l.slice(0, left);
    k.fillText(s, 2, y);
    x = 2 + k.measureText(s).width;
    left -= l.length;
    if (left <= 0) break;
    y += 19;
  }
  if (t % 1 < 0.55) k.fillRect(x + 2, Math.min(y, 33) - 11, 6, 13);
};

/** a to-do in a pill, filling until it is done */
const action: Draw = (c, k, w, h, t, n, m) => {
  const p = ((t * 0.16 + rand(n)) % 1) * 1.35;
  c.beginPath();
  c.roundRect(0, 0, w, h, h / 2);
  fill(c, 0.07, () => c.fill());
  alpha(c, 0.7, () => c.stroke());
  c.save();
  c.clip();
  fill(c, 0.2, () => c.fillRect(0, 0, w * clamp(p), h));
  c.restore();
  k.font = `15px ${faces.sans}`;
  k.textAlign = "center";
  k.fillText(ACTIONS[m % ACTIONS.length], w / 2, h / 2 + 5);
  k.textAlign = "left";
};

/** a wave that ripples in its own place: its peaks rise and fall where they stand, its ends at rest */
const wave: Draw = (c, k, w, h, t, n) => {
  const part = k.createLinearGradient(0, 0, w, 0);
  for (const [at, v] of [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]) part.addColorStop(at, tone(v));
  k.strokeStyle = part;
  k.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    let v = 0;
    for (let j = 0; j < 9; j++) {
      const at = 0.13 + j * 0.093, beat = Math.sin(t * (2.1 + rand(j + n) * 2.6) + rand(j * 3 + n) * 6.3);
      v += beat * (0.35 + 0.65 * rand(j * 5 + n)) * Math.exp(-(((u - at) / 0.03) ** 2));
    }
    k[i ? "lineTo" : "moveTo"](u * w, h / 2 - clamp(0.5 + v * 0.36) * h + h / 2);
  }
  k.stroke();
  k.strokeStyle = "#ffffff";
};

/** a song playing: bars beating in their places, the played ones brighter */
const song: Draw = (c, k, w, h, t, n) => {
  const m = 24, dx = w / m, played = (t * 0.05 + rand(n)) % 1;
  for (let i = 0; i < m; i++) {
    const beat = Math.abs(Math.sin(t * (2.4 + rand(i + n) * 3.2) + rand(i * 7 + n) * 6));
    const l = 3 + (h - 4) * beat * (0.25 + 0.75 * rand(i * 3 + n)) * (0.45 + 0.55 * Math.sin((i / (m - 1)) * Math.PI));
    k.beginPath();
    k.roundRect(i * dx, (h - l) / 2, dx * 0.42, l, 2);
    alpha(k, i / m < played ? 1 : 0.5, () => k.fill());
  }
};

// the standard scalp positions, seen from above
const SCALP = [
  [0, 0], [-0.4, 0], [0.4, 0], [-0.8, 0], [0.8, 0], [0, -0.4], [0, 0.4], [-0.33, -0.42], [0.33, -0.42], [-0.65, -0.47],
  [0.65, -0.47], [-0.33, 0.42], [0.33, 0.42], [-0.65, 0.47], [0.65, 0.47], [-0.25, -0.77], [0.25, -0.77], [-0.25, 0.77], [0.25, 0.77],
];
const scalp: Draw = (c, k, w, h, t, n) => {
  const R = h * 0.45, x0 = w / 2, y0 = h / 2 + 3, a = t * 0.6 + n;
  k.beginPath();
  k.arc(x0, y0, R, 0, 7);
  k.moveTo(x0 - 6, y0 - R + 1);
  k.lineTo(x0, y0 - R - 6);
  k.lineTo(x0 + 6, y0 - R + 1);
  alpha(k, 0.6, () => k.stroke());
  SCALP.forEach(([x, y]) => {
    const on = Math.exp(-((x - Math.cos(a) * 0.6) ** 2 + (y - Math.sin(a * 1.3) * 0.6) ** 2) * 4);
    k.beginPath();
    k.arc(x0 + x * R, y0 + y * R, 1.4 + on * 3.6, 0, 7);
    alpha(k, 0.45 + on * 0.55, () => k.fill());
  });
};

/** one of the clips, in a rounded frame */
const clip: Draw = (c, k, w, h, t, n, m) => {
  const pic = clips.get(CLIPS[m % CLIPS.length]);
  c.beginPath();
  c.roundRect(0, 0, w, h, 9);
  fill(c, 0.12, () => c.fill());
  if (pic) {
    c.save();
    c.clip();
    c.globalAlpha = Math.min(1, c.globalAlpha * 1.35); // the footage a little stronger than the rest
    const f = Math.floor(t * CLIP.fps + rand(n) * CLIP.frames) % CLIP.frames;
    if (Math.floor(m / CLIPS.length) % 2) c.transform(-1, 0, 0, 1, w, 0); // a second showing is mirrored
    c.drawImage(pic, 0, f * CLIP.h, CLIP.w, CLIP.h, 0, 0, w, h);
    c.restore();
  }
  alpha(c, 0.6, () => c.stroke());
};

type Kind = { w: number; h: number; draw: Draw };
const of = (draw: Draw, w: number, h: number): Kind => ({ draw, w, h });
const video = of(clip, 196, 126), KWish = of(wish, 130, 30), KWord = of(word, 160, 26);
const KRule = of(rule, 180, 40), KAct = of(action, 156, 32), KWave = of(wave, 170, 44), KSong = of(song, 104, 26), KCap = of(scalp, 92, 96);
// mostly clips; a word, a rule, a to-do, one wave and one song among them (the owner wants few of those)
const KINDS: Kind[] = [video, video, KWish, video, video, video, KWave, video, video, KRule, video, video, video, KCap, video, video, KAct, video, video, KWord, video, video, KSong, video];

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

const FAR = 0.2, NEAR = 0.84; // sizes at the far and near ends

type Item = { kind: Kind; x: number; y: number; d: number; n: number; m: number };

export function FarField({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const wordsRef = useRef<HTMLCanvasElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const el = wrap.current, canvas = ref.current, front = wordsRef.current, k = front?.getContext("2d");
    const source = document.createElement("canvas"), c = source.getContext("2d");
    const gl = canvas?.getContext("webgl", { antialias: false, premultipliedAlpha: true });
    if (!el || !canvas || !front || !k || !c || !gl) return; // the plain sage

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
    const noise = kept("/plates/blue-noise.png");
    const onNoise = () => {
      if (gone) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise);
      grained = true;
      draw(performance.now());
    };
    whenReady(noise, onNoise);
    const dither = () => {
      if (!grained) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uCell"), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const opening = document.querySelector<HTMLElement>(".tl-open");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const texts = [...el.querySelectorAll<HTMLElement>(".reveal p > span")];
    const face = (v: string, or: string) => `${getComputedStyle(document.body).getPropertyValue(v).trim() || or}, ${or}`;
    faces = {
      sans: face("--font-didact", "sans-serif"),
      mono: face("--font-plex-mono", "monospace"),
      serif: face("--font-thought", "serif"),
      hand: face("--font-hand", "cursive"),
    };
    // the typefaces and the clips are fetched as the section comes near, not with the page
    let fetched = false;
    const fetchAll = () => {
      if (fetched) return;
      fetched = true;
      for (const f of [`italic 24px ${faces.serif}`, `19px ${faces.serif}`, `22px ${faces.hand}`, `13px ${faces.mono}`, `15px ${faces.sans}`]) document.fonts.load(f).catch(() => {});
      for (const name of CLIPS) {
        if (clips.has(name)) continue;
        const img = kept(`/plates/clips/${name}.webp`, true);
        const onClip = () => {
          // light becomes strength, so dark parts let the sage through
          const pic = document.createElement("canvas");
          pic.width = img.width;
          pic.height = img.height;
          const x = pic.getContext("2d", { willReadFrequently: true });
          if (!x) return;
          x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, pic.width, pic.height);
          for (let i = 0; i < d.data.length; i += 4) {
            const v = d.data[i] / 235;
            d.data[i + 3] = 255 * Math.min(1, v * v * (3 - 2 * v) * 1.1);
            d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
          }
          x.putImageData(d, 0, 0);
          clips.set(name, pic);
          if (still) draw(performance.now());
        };
        whenReady(img, onClip);
      }
    };
    let W = 0, H = 0, dpr = 1, fineness = 1, raf = 0, visible = false, last = 0, depth = 0, items: Item[] = [];

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth, h = canvas.parentElement?.clientHeight ?? el.clientHeight;
      front.width = Math.round(w * dpr);
      front.height = Math.round(h * dpr);
      // the pictures: one pixel to a dot, as fine as the screen allows, scaled up by whole screen pixels
      fineness = dpr / Math.max(1, Math.round(dpr * 0.8));
      source.width = canvas.width = Math.ceil(w * fineness);
      source.height = canvas.height = Math.ceil(h * fineness);
      canvas.style.width = `${canvas.width / fineness}px`;
      canvas.style.height = `${canvas.height / fineness}px`;
      if (Math.abs(w - W) < 2 && items.length) {
        H = h;
        return;
      }
      W = w;
      H = h;
      // spread over the window and a little past it, each new one where there is most room
      const count = W < 768 ? 18 : Math.round(Math.min(46, Math.max(28, (W * H) / 35000)));
      items = [];
      for (let i = 0; i < count; i++) {
        const kind = KINDS[(i * 7) % KINDS.length]; // mixed, so like does not sit by like
        // in pairs, left then right, at about the same distance: both sides always hold as many
        const like = items.filter((o) => (o.kind === video) === (kind === video)).length, side = like % 2 ? 1 : -1;
        let best = [0, 0], room = -1;
        for (let k = 0; k < 24; k++) {
          const x = side * (0.05 + rand(i * 31 + k * 7.7) * 0.42), y = rand(i * 17 + k * 3.3 + 50) * 0.92 - 0.46;
          let near = 9;
          for (const o of items) near = Math.min(near, (Math.hypot((x - o.x) * W, (y - o.y) * H * 1.25) / W) * (o.kind === kind ? 0.5 : 1));
          if (near > room) {
            room = near;
            best = [x, y];
          }
        }
        items.push({
          kind,
          m: items.filter((o) => o.kind === kind).length,
          x: best[0],
          y: best[1],
          d: (Math.floor(like / 2) * 0.618034 + (kind === video ? 0 : 0.31) + (side > 0 ? 0.05 : 0)) % 1, // depths spread evenly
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
      k.clearRect(0, 0, front.width, front.height);
      // how far the opening has faded (as --out in transitions.tsx): they come as it goes
      const since = opening ? window.scrollY / (opening.offsetHeight * 0.85) - 0.86 : 1;
      c.fillStyle = c.strokeStyle = k.fillStyle = k.strokeStyle = "#ffffff";
      c.lineJoin = "round";
      for (const o of items.map((i) => {
        const far = i.d + depth + (still ? 0 : t * 0.0045), turn = Math.floor(far);
        return { ...i, z: far - turn, n: i.n + turn * 37, m: i.m + turn * items.filter((o) => o.kind === i.kind).length }; // come round again, it is something new
      }).sort((p, q) => p.z - q.z)) {
        const s = FAR * (NEAR / FAR) ** o.z; // even steps of scroll, even steps of distance
        const { w, h } = o.kind;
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
          const z = q === c ? fineness : dpr;
          q.setTransform(z * s, 0, 0, z * s, z * l, z * u);
          q.lineWidth = Math.max(1.5, 0.85 / s);
          q.lineCap = "round";
        }
        c.globalAlpha = a;
        k.globalAlpha = a * 0.9; // the words, see-through too
        o.kind.draw(c, k, w, h, t, o.n, o.m);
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
    ro.observe(canvas.parentElement ?? canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !still;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    const near = new IntersectionObserver(([e]) => e.isIntersecting && fetchAll(), { rootMargin: "60% 0px" });
    near.observe(el);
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
      near.disconnect();
    };
  }, [revived]);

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
