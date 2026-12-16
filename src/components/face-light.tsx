"use client";

import { useEffect, useRef } from "react";
import { began, kept, useRevived, whenReady } from "@/lib/kept";

/**
 * Contact's heading: a marble head that never moves, and one light that circles it (after a clip the
 * owner sent, redone with our own head and colours). As the light passes the face is cut in two down
 * the nose, whole for a moment, then sinks into the sage and comes back from the other side. Lit
 * live: its shape is baked in /plates/face.png (top half normals, bottom half heights; from Poly
 * Haven's "Marble Bust 01", CC0, scratchpad face_bake.py), each dot walks towards the light to see
 * if the nose or brow stands in the way, and the tone is dithered to sage, light green and white
 * along threads, like cloth. Paused off screen; a still, side-lit face for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform sampler2D uFace; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec3 uBox; uniform float uCell; uniform vec3 uSun;
const float DEEP = 0.689;   // how far the head reaches back, as a share of its box
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 at(vec2 u, float low){ return texture2D(uFace, vec2(u.x, (u.y + low) * 0.5)).rgb; }
float height(vec2 u){ vec3 c = at(u, 1.0); return c.b < 0.5 ? -1.0 : (c.r * 65280.0 + c.g * 255.0) / 65535.0 * DEEP; }
void main(){
  vec3 ground = vec3(111.0, 143.0, 121.0) / 255.0, pale = vec3(180.0, 200.0, 185.0) / 255.0;
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), cell = floor(px / uCell);
  vec2 u = ((cell + 0.5) * uCell - uBox.xy) / uBox.z;          // its place in the head's box
  gl_FragColor = vec4(ground, 1.0);
  if (u.x < 0.004 || u.y < 0.004 || u.x > 0.996 || u.y > 0.996) return;
  vec3 m = at(u, 0.0);
  float z = height(u);
  if (z < 0.0) return;
  vec3 n = normalize(m * 2.0 - 1.0);
  float lit = max(0.0, dot(n, uSun));
  // towards the light: anything in the way?
  float grain = texture2D(uNoise, (cell + 0.5) / 64.0).r, shade = 1.0;
  for (int i = 0; i < 44; i++) {
    float d = 0.012 + (float(i) + grain) * 0.0125;
    vec2 q = u + vec2(uSun.x, -uSun.y) * d;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) break;
    shade = min(shade, 1.0 - smoothstep(0.004, 0.02, height(q) - (z + uSun.z * d + 0.006)));
  }
  float tone = smoothstep(0.02, 0.8, lit * shade);
  // threads: short runs across and down, so an edge frays like cloth
  bool over = mod(cell.x + cell.y, 2.0) < 1.0;
  float thread = over ? hash(vec2(cell.y, floor(cell.x / 7.0 + hash(vec2(cell.y, 3.0))))) : hash(vec2(floor(cell.y / 7.0 + hash(vec2(cell.x, 5.0))), cell.x + 91.0));
  float lv = min(2.0, floor(tone * 2.0 + mix(grain, thread, 0.4) * 0.98));
  gl_FragColor = vec4(lv < 0.5 ? ground : lv < 1.5 ? pale : vec3(1.0), 1.0);
}`;

const ROUND = 2.8; // seconds for the light to go once round

export function FaceLight() {
  const ref = useRef<HTMLCanvasElement>(null);
  const revived = useRevived(ref);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
    if (!canvas || !gl) return; // the plain sage
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("uFace"), 0);
    gl.uniform1i(u("uNoise"), 1);

    let left = 2, raf = 0, visible = true, dead = false;
    const t0 = began("face"), textures: (WebGLTexture | null)[] = [];
    const draw = (now: number) => {
      if (left) return;
      // it starts side-lit, lingers in front and hurries round the back, where the face is dark
      const turn = still ? -0.95 : ((now - t0) / 1000 / ROUND) * Math.PI * 2 - 1.5, a = turn - 0.5 * Math.sin(turn);
      const sun = [Math.sin(a), 0.22, Math.cos(a)], l = Math.hypot(...sun);
      gl.uniform3f(u("uSun"), sun[0] / l, sun[1] / l, sun[2] / l);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      draw(now);
      raf = visible && !dead ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && !left && !still && !dead) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      // on the right on wide screens; on phones above the words, between them and the header
      const words = canvas.parentElement?.querySelector(".stage-text")?.getBoundingClientRect();
      const top = 62, room = words ? words.top - canvas.getBoundingClientRect().top - top - 8 : h * 0.6;
      const s = w < 768 ? Math.min(room, w * 1.1) : Math.min(h * 0.9, w * 0.6);
      const x = w < 768 ? (w - s) / 2 : Math.min(w * 0.7 - s / 2, w - s), y = w < 768 ? top + (room - s) / 2 : (h - s) / 2 + h * 0.02;
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform3f(u("uBox"), x * dpr, y * dpr, s * dpr);
      gl.uniform1f(u("uCell"), Math.max(1, Math.round((w < 768 ? 1.5 : 2.4) * dpr)));
      draw(performance.now());
    };

    ["face", "blue-noise"].forEach((name, i) => {
      const img = kept(`/plates/${name}.png`);
      const onImage = () => {
        if (dead) return;
        textures[i] = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        const wrap = i ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // the data as written, not colour-managed
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        if (--left) return;
        size();
        canvas.dataset.on = "1";
        start();
      };
      whenReady(img, onImage);
    });

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    document.fonts.ready.then(() => !dead && size());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [revived]);

  return <canvas ref={ref} className="stage-clip flow-dots" role="img" aria-label="A marble head, lit by a light circling it" />;
}
