"use client";

import { useEffect, useRef } from "react";
import { kept, useRevived, whenReady } from "@/lib/kept";

/**
 * A film over a whole heading, dithered live: only its light is used, rounded to sage, light green
 * and white against blue noise and short threads, like cloth. It fills the heading and thins out
 * behind the words and under the header, so both stay clear. About plays neurons drifting past
 * (/plates/neurons.mp4, one six-second loop of a clip the owner sent, scratchpad film.py); the landing's
 * band plays another of the owner's clips, its lines as the light, turned on its side (/plates/band.mp4,
 * scratchpad film_band.py). Paused
 * off screen; one still frame for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uFilm; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec4 uFit; uniform float uCell; uniform vec4 uWords[8]; uniform float uTop; uniform float uHead; uniform float uTurn; uniform float uFine; uniform vec3 uGround; uniform vec3 uPale; uniform float uBare; uniform float uStrength;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 ground = uGround, pale = uPale;
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), cell = floor(px / uCell), at = (cell + 0.5) * uCell;
  // its place in the film, which may be turned a quarter: clockwise 1, the other way -1
  vec2 f = (at / uRes - 0.5) * uFit.xy + uFit.zw - 0.5;
  if (uTurn > 0.5) f = vec2(f.y, -f.x);
  else if (uTurn < -0.5) f = vec2(-f.y, f.x);
  float light = texture2D(uFilm, f + 0.5).g;
  float tone = uFine + uBare > 0.5 ? clamp((light - 0.03) / 0.8, 0.0, 1.0) : smoothstep(0.085, 0.42, light);   // fine: every shade counts
  // clear of the words (a soft-edged box) and of the header
  for (int i = 0; i < 8; i++) tone *= smoothstep(0.0, 1.0, length(max(abs(at - uWords[i].xy) - uWords[i].zw, 0.0)) / ((uTop * 2.2)));
  if (uHead > 0.5) tone *= smoothstep(uTop * 0.8, uTop * 3.2, at.y);
  float grain = texture2D(uNoise, (cell + 0.5) / 64.0).r;
  bool over = mod(cell.x + cell.y, 2.0) < 1.0;
  float thread = over ? hash(vec2(cell.y, floor(cell.x / 7.0 + hash(vec2(cell.y, 3.0))))) : hash(vec2(floor(cell.y / 7.0 + hash(vec2(cell.x, 5.0))), cell.x + 91.0));
  if (uBare > 0.5) { gl_FragColor = vec4(tone * uStrength); return; }   // white light, nothing else
  // smooth tone, no dither (the owner, 31 December 2026): the panel's colour, through its paler tint, to white
  gl_FragColor = vec4(tone < 0.5 ? mix(ground, pale, tone * 2.0) : mix(pale, vec3(1.0), tone * 2.0 - 1.0), 1.0);
}`;

export function FilmDither({
  src,
  label,
  words = ".stage-text",
  turn = 0,
  header = true,
  fine = false,
  behind = 0,
  shape: filmShape = 16 / 9,
  top = false,
}: {
  src: string;
  label: string;
  /** what to keep clear of: up to eight blocks of text or pictures beside the canvas; empty, nothing (it plays under the words) */
  words?: string;
  /** a tall film: 1 turns it a quarter clockwise in a wide place, -1 the other way; in a tall place it stays upright */
  turn?: 0 | 1 | -1;
  /** it starts under the site's header, so it thins out there */
  header?: boolean;
  /** smaller dots and all the film's shades, for a detailed picture */
  fine?: boolean;
  /** white dots this faint (0..1) covering the whole of its section, behind what stands in it */
  behind?: number;
  /** the film's width over its height, as it is shown */
  shape?: number;
  /** a place shorter than the film shows the film's top, not its middle */
  top?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current, video = film.current, home = canvas?.parentElement;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: behind > 0 });
    if (!canvas || !video || !home || !gl) return; // the plain sage
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const prog = gl.createProgram()!;
    for (const [type, code] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, code);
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
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const texture = (unit: number, name: string, filter: number, wrap: number) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap);
      gl.uniform1i(u(name), unit);
      return tex;
    };
    const textures = [texture(0, "uFilm", gl.LINEAR, gl.CLAMP_TO_EDGE), texture(1, "uNoise", gl.NEAREST, gl.REPEAT)];

    let raf = 0, visible = true, dead = false, grained = false, shown = -1, last = 0, asked = 0;
    // drawn when the film has a new frame, not at every turn of the screen
    const eachFrame = "requestVideoFrameCallback" in video;
    const draw = (again = false) => {
      if (!grained || video.readyState < 2) return;
      if (video.currentTime === shown && !again) return; // the same frame still
      shown = video.currentTime;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!canvas.dataset.on) canvas.dataset.on = "1";
    };
    const onFrame = () => {
      asked = 0;
      if (dead) return;
      draw();
      if (visible) asked = video.requestVideoFrameCallback(onFrame);
    };
    const loop = (now: number) => {
      if (now - last > 38) {
        last = now;
        draw();
      }
      raf = visible && !dead ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (dead) return;
      if (!still) video.play().catch(() => {}); // a phone saving power may refuse: the first frame stays
      draw(true);
      if (eachFrame) {
        if (!asked) asked = video.requestVideoFrameCallback(onFrame);
      } else if (!raf) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = home.clientWidth, h = home.clientHeight;
      if (!w || !h) return;
      // one pixel of the canvas to a dot; the page scales it up by whole screen pixels
      const cell = Math.max(1, Math.round((fine ? 1.3 : behind ? 1.8 : w < 768 ? 1.5 : 2.4) * dpr)), k = dpr / cell;
      canvas.width = Math.ceil(w * k);
      canvas.height = Math.ceil(h * k);
      canvas.style.width = `${canvas.width / k}px`;
      canvas.style.height = `${canvas.height / k}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const turned = w > h ? turn : 0; // a tall film stays upright in a tall place
      const shape = w / h / (turn && !turned ? 1 / filmShape : filmShape); // it covers the place, cropped at the sides or top and bottom
      const box = canvas.getBoundingClientRect(), clear = new Float32Array(32).map((_, i) => (i % 4 < 2 ? -1e5 : 0));
      [...((words && canvas.parentElement?.querySelectorAll(words)) || [])].slice(0, 8).forEach((block, i) => {
        let [l, t, r, b] = [1e5, 1e5, -1e5, -1e5];
        const inner = block.querySelectorAll("h1, p, a, li, span");
        for (const el of inner.length ? inner : [block]) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const q = (el instanceof HTMLCanvasElement ? el : range).getBoundingClientRect();
          if (!q.width) continue;
          [l, t, r, b] = [Math.min(l, q.left - box.left), Math.min(t, q.top - box.top), Math.max(r, q.right - box.left), Math.max(b, q.bottom - box.top)];
        }
        if (r > l) clear.set([((l + r) / 2) * k, ((t + b) / 2) * k, ((r - l) / 2 + 8) * k, ((b - t) / 2 + 8) * k], i * 4);
      });
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      const across = Math.min(1, shape);
      // a narrow window looks to the right of the middle, where most of the neurons pass
      const down = Math.min(1, 1 / shape);
      gl.uniform4f(u("uFit"), across, down, Math.min(turn || behind ? 0.5 : 0.66, 1 - across / 2), top ? down / 2 : 0.5);
      gl.uniform1f(u("uBare"), behind ? 1 : 0);
      gl.uniform1f(u("uStrength"), behind || 1);
      gl.uniform1f(u("uCell"), 1);
      gl.uniform1f(u("uTop"), 62 * k);
      gl.uniform1f(u("uHead"), header ? 1 : 0);
      gl.uniform1f(u("uTurn"), turned);
      gl.uniform1f(u("uFine"), fine ? 1 : 0);
      // its ground is its panel's colour; the middle tone halfway to white
      const g = (getComputedStyle(home).backgroundColor.match(/[\d.]+/g) ?? ["31", "138", "104"]).slice(0, 3).map((v) => Number(v) / 255);
      gl.uniform3f(u("uGround"), g[0], g[1], g[2]);
      gl.uniform3f(u("uPale"), g[0] * 0.48 + 0.52, g[1] * 0.48 + 0.52, g[2] * 0.48 + 0.52);
      gl.uniform4fv(u("uWords[0]"), clear);
      draw(true);
    };

    const noise = kept("/plates/blue-noise.png");
    whenReady(noise, () => {
      if (dead) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, noise);
      grained = true;
      size();
      start();
    });

    const ro = new ResizeObserver(size);
    ro.observe(home);
    window.addEventListener("brandchange", size);
    document.fonts.ready.then(() => !dead && size());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else video.pause();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      video.pause();
      cancelAnimationFrame(raf);
      if (asked) video.cancelVideoFrameCallback(asked);
      ro.disconnect();
      window.removeEventListener("brandchange", size);
      io.disconnect();
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, words, turn, header, fine, behind, filmShape, top, revived]);

  return (
    <>
      <video ref={film} className="film-source" src={src} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden />
      <canvas ref={ref} className={behind ? "film-behind" : "stage-clip film-dots"} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />
    </>
  );
}
