"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { LogoMark } from "@/components/logo-mark";
import { kept, useRevived, whenReady } from "@/lib/kept";

/**
 * The first thing a visitor sees, until the site has loaded: a meadow between two trees (the owner's
 * clip, /plates/preload-scene.mp4, design/preloader/scene.py), dithered live white on the sage, with the
 * mark standing in the sky as a giant sun. In the sun the mark swaps with a brain, an orchid and a pair
 * of kidney beans (/plates/preload-sun.png, design/preloader/sun.py, played by CSS so it runs before
 * any script). Once everything is in, the meadow fades, the mark shrinks up into the header's place
 * at the top left, and the site is there underneath. Only on a full load: moving between pages never
 * shows it again.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uFilm; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec2 uFit;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 ground = vec3(111.0, 143.0, 121.0) / 255.0, pale = vec3(180.0, 200.0, 185.0) / 255.0;
  vec2 cell = floor(vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y));
  float tone = texture2D(uFilm, ((cell + 0.5) / uRes - 0.5) * uFit + 0.5).g;
  float grain = texture2D(uNoise, (cell + 0.5) / 64.0).r;
  bool over = mod(cell.x + cell.y, 2.0) < 1.0;
  float thread = over ? hash(vec2(cell.y, floor(cell.x / 7.0 + hash(vec2(cell.y, 3.0))))) : hash(vec2(floor(cell.y / 7.0 + hash(vec2(cell.x, 5.0))), cell.x + 91.0));
  float lv = min(2.0, floor(tone * 2.0 + mix(grain, thread, 0.4) * 0.98));
  gl_FragColor = vec4(lv < 0.5 ? ground : lv < 1.5 ? pale : vec3(1.0), 1.0);
}`;

const FILM_SHAPE = 16 / 9;
const AT_LEAST = 2400; // one whole round of the sun, then the mark goes home
const AT_MOST = 12000; // a page whose last picture never comes still opens
const HOME = 900; // the mark travelling to the header

type Phase = "wait" | "home" | "gone";

export function Preloader() {
  preload("/plates/preload-sun.png", { as: "image", fetchPriority: "high" });
  preload("/plates/preload-scene.png", { as: "image", fetchPriority: "high" });
  preload("/plates/blue-noise.png", { as: "image" });

  const [phase, setPhase] = useState<Phase>("wait");
  const root = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const revived = useRevived(canvas);

  // when to open: the page fully loaded, the sun gone round once, the meadow seen for a moment
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false;
    const timers: number[] = [];
    const later = (ms: number, then: () => void) => timers.push(window.setTimeout(() => !dead && then(), Math.max(0, ms)));

    const open = () => {
      if (dead) return;
      if (still) {
        setPhase("home");
        later(500, () => setPhase("gone"));
        return;
      }
      const s = sun.current, r = root.current;
      const mark = document.querySelector("header .brand-mark");
      if (!s || !r || !mark) return setPhase("gone");
      // from the giant sun down to the header's mark, top left
      const from = s.getBoundingClientRect(), to = mark.getBoundingClientRect();
      r.style.setProperty("--to-x", `${to.left - from.left}px`);
      r.style.setProperty("--to-y", `${to.top - from.top}px`);
      r.style.setProperty("--to-s", (to.width / from.width).toFixed(4));
      setPhase("home");
      later(HOME, () => setPhase("gone"));
    };

    const loaded = () => {
      const now = performance.now();
      const seen = Number(canvas.current?.dataset.on ?? 0);
      // the meadow, if it is already playing, for a moment more
      const wait = Math.max(AT_LEAST - now, seen ? seen + 900 - now : 0);
      later(Math.min(wait, AT_MOST - now), open);
    };
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    later(AT_MOST - performance.now(), open);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("load", loaded);
    };
  }, []);

  // the meadow, dithered live, one canvas pixel to a dot
  useEffect(() => {
    const c = canvas.current, video = film.current, home = c?.parentElement;
    const gl = c?.getContext("webgl", { antialias: false });
    if (!c || !video || !home || !gl) return; // the still stays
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

    let dead = false, grained = false, shown = -1, asked = 0, raf = 0;
    const eachFrame = "requestVideoFrameCallback" in video;
    const draw = (again = false) => {
      if (!grained || video.readyState < 2) return;
      if (video.currentTime === shown && !again) return;
      shown = video.currentTime;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!c.dataset.on) c.dataset.on = String(Math.round(performance.now()));
    };
    const onFrame = () => {
      asked = 0;
      if (dead) return;
      draw();
      asked = video.requestVideoFrameCallback(onFrame);
    };
    const loop = () => {
      draw();
      raf = dead ? 0 : requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = home.clientWidth, h = home.clientHeight;
      if (!w || !h) return;
      const cell = Math.max(1, Math.round((w < 768 ? 1.5 : 2.4) * dpr)), k = dpr / cell;
      c.width = Math.ceil(w * k);
      c.height = Math.ceil(h * k);
      c.style.width = `${c.width / k}px`;
      c.style.height = `${c.height / k}px`;
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(u("uRes"), c.width, c.height);
      const shape = w / h;
      gl.uniform2f(u("uFit"), Math.min(1, shape / FILM_SHAPE), Math.min(1, FILM_SHAPE / shape)); // covers, from the middle
      draw(true);
    };
    const start = () => {
      if (dead) return;
      if (!still) video.play().catch(() => {});
      draw(true);
      if (eachFrame) {
        if (!asked) asked = video.requestVideoFrameCallback(onFrame);
      } else if (!raf) raf = requestAnimationFrame(loop);
    };

    const noise = kept("/plates/blue-noise.png");
    whenReady(noise, () => {
      if (dead) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, noise);
      grained = true;
      size();
      if (video.readyState >= 2) start();
      else video.addEventListener("loadeddata", start, { once: true });
    });
    const ro = new ResizeObserver(size);
    ro.observe(home);
    return () => {
      dead = true;
      video.pause();
      video.removeEventListener("loadeddata", start);
      cancelAnimationFrame(raf);
      if (asked) video.cancelVideoFrameCallback(asked);
      ro.disconnect();
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [revived]);

  if (phase === "gone") return null;
  return (
    <div ref={root} className="preload" data-phase={phase} aria-hidden>
      <div className="preload__dive">
        <div className="preload__scene">
          <video ref={film} className="film-source" src="/plates/preload-scene.mp4" muted loop playsInline autoPlay preload="auto" tabIndex={-1} />
          <canvas ref={canvas} className="preload__meadow" />
        </div>
        <div ref={sun} className="preload__sun" />
        <LogoMark className="preload__rim" />
      </div>
    </div>
  );
}
