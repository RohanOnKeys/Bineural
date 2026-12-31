"use client";

import { useEffect, useRef } from "react";
import { began, kept, useRevived, whenReady } from "@/lib/kept";

/**
 * About's folds, live, fold by fold: the same round dots as the still picture, but each fold of the
 * brain is one piece (found by a watershed in scratchpad folds_map2.py) and lights up as one. Most
 * folds rest dim on the sage, a few stay lit; a wave rolls through the folds from neighbour to neighbour, each
 * fold it reaches turning white, then fading back. Data in /plates/<name>-dots.png, one pixel
 * per dot: R its radius, G when the wave reaches its fold, B the fold's resting light (0 = groove).
 * WebGL, one pass, fitted like the CSS picture underneath (cover, bottom), which stays as the
 * fallback. Paused off screen; still for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uDots; uniform vec2 uGrid; uniform vec2 uRes; uniform float uT;
uniform vec3 uPale; uniform vec3 uMid; uniform vec3 uDark; uniform vec3 uGround;
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float s = max(uRes.x / uGrid.x, uRes.y / uGrid.y);                 // cover
  vec2 off = vec2((uRes.x - uGrid.x * s) * 0.5, uRes.y - uGrid.y * s);  // aligned to the bottom
  vec2 g = (p - off) / s;
  vec2 id = floor(g);
  vec4 c = vec4(0.0);
  if (id.x >= 0.0 && id.y >= 0.0 && id.x < uGrid.x && id.y < uGrid.y) c = texture2D(uDots, (id + 0.5) / uGrid);
  float d = length((fract(g) - 0.5) * s) - c.r * 0.5 * s;
  float a = c.r > 0.0 ? clamp(0.5 - d, 0.0, 1.0) : 0.0;
  // the wave: a band of folds rolling through, each fold dark for a moment, then back to its rest
  float x = fract(uT * 0.075 - c.g);
  float wave = smoothstep(0.0, 0.035, x) * (1.0 - smoothstep(0.05, 0.16, x));
  float lv = c.b > 0.0 ? max(c.b, wave) : 0.0;
  vec3 ink = lv < 0.5 ? mix(uPale, uMid, lv * 2.0) : mix(uMid, uDark, lv * 2.0 - 1.0);
  gl_FragColor = vec4(mix(uGround, ink, a), 1.0);
}`;


export function FlowDots({ name }: { name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const prog = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return;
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
    // its panel's colour, a tone a fifth of the way to white, one halfway, and white
    const tone = () => {
      const bg = (getComputedStyle(canvas.parentElement ?? canvas).backgroundColor.match(/[\d.]+/g) ?? ["18", "20", "24"]).slice(0, 3).map((v) => Number(v) / 255);
      const toward = (k: number) => bg.map((v) => v * (1 - k) + k);
      gl.uniform3fv(u("uPale"), toward(0.2));
      gl.uniform3fv(u("uMid"), toward(0.52));
      gl.uniform3fv(u("uDark"), [1, 1, 1]);
      gl.uniform3fv(u("uGround"), bg);
    };
    tone();

    let tex: WebGLTexture | null = null, ready = false, raf = 0, visible = true, dead = false;
    const t0 = began("folds");
    const draw = (now: number) => {
      if (!ready) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uT"), still ? 4 : (now - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let last = 0;
    const loop = (now: number) => {
      if (now - last > 30) {
        last = now;
        draw(now);
      }
      raf = visible && !still && !dead ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && ready && !still) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      tone();
      draw(performance.now());
    };

    const img = kept(`/plates/${name}-dots.png`);
    const onDots = () => {
      if (dead) return;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // the data as written, not colour-managed
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform1i(u("uDots"), 0);
      gl.uniform2f(u("uGrid"), img.width, img.height);
      ready = true;
      size();
      canvas.dataset.on = "1";
      start();
    };
    whenReady(img, onDots);

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    window.addEventListener("brandchange", size);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("brandchange", size);
      io.disconnect();
      if (tex) gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [name, revived]);

  return <canvas ref={ref} className="stage-clip flow-dots" aria-hidden />;
}
