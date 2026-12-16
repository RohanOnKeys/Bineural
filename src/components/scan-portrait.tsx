"use client";

import { useEffect, useRef } from "react";
import { began, kept, useRevived, whenReady } from "@/lib/kept";

/**
 * A portrait on an old screen: a cut-out photo in white light on the sage, drawn in solid scan lines,
 * wider where the photo is lighter, that bend a touch over the face. A soft bright band rolls down now
 * and then and the lines shiver by a hair. WebGL; the photo is grey with its cut-out edge, shown
 * whole (scratchpad founders.py); the section's own sage shows behind. Paused
 * off screen; still for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uPic; uniform vec2 uRes; uniform float uLines; uniform float uT;
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
vec2 look(vec2 u){ vec4 c = texture2D(uPic, u); return vec2(c.r, c.a); }
void main(){
  vec2 u = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
  u.x += (hash(floor(u.y * uLines) + floor(uT * 12.0)) - 0.5) * 0.0012;   // a hair of shiver on every line
  vec2 here = look(u);
  vec2 soft = (here + look(u + vec2(0.01, 0.0)) + look(u - vec2(0.01, 0.0)) + look(u + vec2(0.0, 0.01)) + look(u - vec2(0.0, 0.01))) / 5.0;
  float band = (fract(u.y * 0.8 - uT * 0.11) - 0.5) * 9.0, roll = exp(-band * band);
  // solid white lines, bending over the face: thin even in the darkest hair, all but touching in the light
  float wide = mix(0.11, 0.96, here.x) + 0.07 * roll + 0.015 * sin(uT * 37.0) * sin(uT * 5.3);
  float off = abs(fract(u.y * uLines + (soft.x - 0.5) * 0.9 * soft.y) - 0.5) * 2.0;
  float a = clamp((wide - off) / (2.0 * uLines / uRes.y) + 0.5, 0.0, 1.0);
  // it stands free on the page's sage, so it melts away at the sides and below instead of being cut
  float edge = smoothstep(0.0, 0.07, u.x) * (1.0 - smoothstep(0.93, 1.0, u.x)) * (1.0 - smoothstep(0.86, 1.0, u.y));
  gl_FragColor = vec4(clamp(a, 0.0, 1.0) * smoothstep(0.1, 0.9, here.y) * edge);
}`;


export function ScanPortrait({ src, name }: { src: string; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: true });
    if (!canvas || !gl) return;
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

    let tex: WebGLTexture | null = null, raf = 0, visible = false, dead = false;
    const t0 = began(src);
    const draw = (now: number) => {
      if (!tex) return;
      gl.uniform1f(u("uT"), still ? 2 : ((now - t0) / 1000) % 600);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let last = 0;
    const loop = (now: number) => {
      if (now - last > 30) {
        last = now;
        draw(now);
      }
      raf = visible && !dead ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && tex && visible && !still && !dead) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uLines"), canvas.height / Math.max(3, Math.round(2.6 * dpr))); // whole screen pixels to a line
      draw(performance.now());
    };
    const img = kept(src);
    whenReady(img, () => {
      if (dead) return;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      size();
      start();
    });
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, revived]);

  return <canvas ref={ref} className="founder-photo" role="img" aria-label={name} />;
}
