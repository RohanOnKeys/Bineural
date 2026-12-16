"use client";

import { useEffect, useRef } from "react";
import { kept, useRevived, whenReady } from "@/lib/kept";

/**
 * A film over a whole heading, dithered live: only its light is used, rounded to sage, light green
 * and white against blue noise and short threads, like cloth. It fills the heading and thins out
 * behind the words and under the header, so both stay clear. About plays neurons drifting past
 * (/plates/neurons.mp4, one six-second loop of a clip the owner sent, scratchpad film.py). Paused
 * off screen; one still frame for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uFilm; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec3 uFit; uniform float uCell; uniform vec4 uWords; uniform float uTop;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 ground = vec3(111.0, 143.0, 121.0) / 255.0, pale = vec3(180.0, 200.0, 185.0) / 255.0;
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), cell = floor(px / uCell), at = (cell + 0.5) * uCell;
  float light = texture2D(uFilm, (at / uRes - 0.5) * uFit.xy + vec2(uFit.z, 0.5)).g;
  float tone = smoothstep(0.085, 0.42, light);
  // clear of the words (a soft-edged box) and of the header
  vec2 d = max(abs(at - uWords.xy) - uWords.zw, 0.0);
  tone *= smoothstep(0.0, 1.0, length(d) / (uTop * 2.2));
  tone *= smoothstep(uTop * 0.8, uTop * 3.2, at.y);
  float grain = texture2D(uNoise, (cell + 0.5) / 64.0).r;
  bool over = mod(cell.x + cell.y, 2.0) < 1.0;
  float thread = over ? hash(vec2(cell.y, floor(cell.x / 7.0 + hash(vec2(cell.y, 3.0))))) : hash(vec2(floor(cell.y / 7.0 + hash(vec2(cell.x, 5.0))), cell.x + 91.0));
  float lv = min(2.0, floor(tone * 2.0 + mix(grain, thread, 0.4) * 0.98));
  gl_FragColor = vec4(lv < 0.5 ? ground : lv < 1.5 ? pale : vec3(1.0), 1.0);
}`;

export function FilmDither({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current, video = film.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
    if (!canvas || !video || !gl) return; // the plain sage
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

    let raf = 0, visible = true, dead = false, grained = false, shown = -1;
    const draw = (again = false) => {
      if (!grained || video.readyState < 2) return;
      if (video.currentTime === shown && !again) return; // the same frame still
      shown = video.currentTime;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.on = "1";
    };
    const loop = () => {
      draw();
      raf = visible && !dead ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (dead) return;
      if (!still) video.play().catch(() => {}); // a phone saving power may refuse: the first frame stays
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const shape = w / h / (16 / 9); // it covers the heading, cropped at the sides or top and bottom
      const words = canvas.parentElement?.querySelector(".stage-text"), box = canvas.getBoundingClientRect();
      let [l, t, r, b] = [1e5, 1e5, -1e5, -1e5];
      for (const el of words?.querySelectorAll("h1, p") ?? []) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const q = range.getBoundingClientRect();
        if (!q.width) continue;
        [l, t, r, b] = [Math.min(l, q.left - box.left), Math.min(t, q.top - box.top), Math.max(r, q.right - box.left), Math.max(b, q.bottom - box.top)];
      }
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      const across = Math.min(1, shape);
      // a narrow window looks to the right of the middle, where most of the neurons pass
      gl.uniform3f(u("uFit"), across, Math.min(1, 1 / shape), Math.min(0.66, 1 - across / 2));
      gl.uniform1f(u("uCell"), Math.max(1, Math.round((w < 768 ? 1.5 : 2.4) * dpr)));
      gl.uniform1f(u("uTop"), 62 * dpr);
      if (r > l) gl.uniform4f(u("uWords"), ((l + r) / 2) * dpr, ((t + b) / 2) * dpr, ((r - l) / 2 + 8) * dpr, ((b - t) / 2 + 8) * dpr);
      else gl.uniform4f(u("uWords"), -1e5, -1e5, 0, 0);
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
    ro.observe(canvas);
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
      ro.disconnect();
      io.disconnect();
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, revived]);

  return (
    <>
      <video ref={film} className="film-source" src={src} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden />
      <canvas ref={ref} className="stage-clip flow-dots" role="img" aria-label={label} />
    </>
  );
}
