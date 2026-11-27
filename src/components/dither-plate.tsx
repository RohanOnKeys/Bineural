"use client";

import { useEffect, useRef } from "react";

/**
 * Renders an ink-density map (grayscale PNG, white = ink) as an 8×8 Bayer
 * ordered dither, coloured with the Bineural gradient.
 *
 * Motion (carbon ⇄ silicon):
 *  - reveal: a scan line descends; ahead of it the plate is coarse logo-sized
 *    blocks, behind it the blocks resolve level by level into fine dither.
 *  - pointer: blocks re-coarsen around the cursor.
 */

type Mode = "dark" | "paper";

export type DitherPlateProps = {
  src: string;
  mode?: Mode;
  /** Base dot size in CSS px. */
  cell?: number;
  /** Reveal duration in seconds. */
  duration?: number;
  /** Delay before the reveal starts once visible, seconds. */
  delay?: number;
  /** Horizontal alignment of the contained image, 0 = left, 1 = right. */
  align?: number;
  /** Padding around the image inside the canvas, CSS px. */
  pad?: number;
  /** Pointer coarsening radius in CSS px. */
  radius?: number;
  className?: string;
  label?: string;
};

// Gradient stops sampled from the logo, top → bottom.
const STOPS: [number, string][] = [
  [0.0, "#4c7ad8"],
  [0.29, "#6883d9"],
  [0.39, "#7f85cf"],
  [0.49, "#a183c0"],
  [0.59, "#c37fa8"],
  [0.68, "#df7986"],
  [0.78, "#f27768"],
  [0.88, "#fc7345"],
  [1.0, "#fa532d"],
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const VERT = `
attribute vec2 a_p;
void main() { gl_Position = vec4(a_p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res;      // canvas size, device px
uniform vec4 u_rect;     // image rect (x, y, w, h), device px, top-left origin
uniform float u_cell;    // base cell, device px
uniform float u_scan;    // scan line y, device px
uniform float u_band;    // band height, device px
uniform vec3 u_mouse;    // x, y (device px), strength 0..1
uniform float u_radius;
uniform float u_time;
uniform float u_live;    // 1 = hover flicker on
uniform float u_dark;    // 1 = dark ground
uniform vec3 u_c[9];
uniform float u_s[9];

float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }


float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

vec3 grad(float y) {
  vec3 c = u_c[0];
  for (int i = 1; i < 9; i++) {
    c = mix(c, u_c[i], clamp((y - u_s[i - 1]) / (u_s[i] - u_s[i - 1]), 0.0, 1.0));
  }
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  float C = u_cell * 8.0;
  vec2 ci = floor(p / C);
  vec2 cc = (ci + 0.5) * C;

  float lvl = 0.0;

  // --- scan reveal (blocky, with a ragged leading edge)
  float dy = cc.y - u_scan;
  float edge = u_band * (0.35 + 0.65 * h21(vec2(ci.x, 7.0)));
  if (dy > edge) discard;
  if (dy > 0.0) {
    if (h21(ci + floor(u_scan / C)) > 0.78) discard;
    lvl = 3.0;
  } else if (dy > -u_band) lvl = 2.0;
  else if (dy > -2.0 * u_band) lvl = 1.0;

  // --- pointer
  float md = length(cc - u_mouse.xy) / u_radius;
  float m = u_mouse.z * (1.0 - md);
  m += u_live * (h21(ci + floor(u_time * 7.0)) - 0.5) * 0.35 * step(0.0, m);
  if (m > 0.62) lvl = max(lvl, 3.0);
  else if (m > 0.36) lvl = max(lvl, 2.0);
  else if (m > 0.12) lvl = max(lvl, 1.0);

  float cell = u_cell * exp2(lvl);
  vec2 q = floor(p / cell);
  vec2 ctr = (q + 0.5) * cell;
  vec2 uv = (ctr - u_rect.xy) / u_rect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) discard;

  // box-ish average over the cell
  vec2 o = 0.25 * cell / u_rect.zw;
  float dens = 0.25 * (
    texture2D(u_tex, uv + vec2(-o.x, -o.y)).r + texture2D(u_tex, uv + vec2(o.x, -o.y)).r +
    texture2D(u_tex, uv + vec2(-o.x, o.y)).r + texture2D(u_tex, uv + vec2(o.x, o.y)).r);

  float thr = bayer8(q) + 1.0 / 128.0;
  if (dens <= thr) discard;

  vec3 col = grad(ctr.y / u_res.y);
  // coarse blocks lean toward the logo's white pixels (on paper: a deeper tone of the gradient)
  if (u_dark > 0.5) col = mix(col, vec3(0.96, 0.955, 0.94), lvl >= 3.0 ? 0.82 : (lvl >= 2.0 ? 0.35 : 0.0));
  else col *= lvl >= 3.0 ? 0.72 : (lvl >= 2.0 ? 0.86 : 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function DitherPlate({
  src,
  mode,
  cell = 2,
  duration = 2.4,
  delay = 0,
  align = 0.5,
  pad = 0,
  radius = 120,
  className,
  label,
}: DitherPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let raf = 0;
    let visible = false;
    let started = -1; // ms timestamp the reveal began
    let revealed = reduce;
    let dpr = 1;
    let rect = [0, 0, 1, 1];
    const mouse = { x: -1e4, y: -1e4, s: 0, tx: -1e4, ty: -1e4, ts: 0 };

    const img = new Image();
    img.decoding = "async";
    img.src = src;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (img.naturalWidth) {
        const p = pad * dpr;
        const aw = w - 2 * p;
        const ah = h - 2 * p;
        const s = Math.min(aw / img.naturalWidth, ah / img.naturalHeight);
        const iw = img.naturalWidth * s;
        const ih = img.naturalHeight * s;
        rect = [p + (aw - iw) * align, p + (ah - ih) / 2, iw, ih];
      }
    };

    // ---------- Canvas2D fallback: one static frame
    const drawFallback = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx || !img.naturalWidth) return;
      layout();
      const c = Math.max(1, Math.round(cell * dpr));
      const W = Math.ceil(canvas.width / c);
      const H = Math.ceil(canvas.height / c);
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d");
      if (!octx) return;
      octx.drawImage(img, rect[0] / c, rect[1] / c, rect[2] / c, rect[3] / c);
      const ink = octx.getImageData(0, 0, W, H);
      const out = octx.createImageData(W, H);
      const stops = STOPS.map(([s, h]) => [s, ...hex(h)]);
      // 8×8 Bayer: the finest bit carries the largest weight (16, 4, 1).
      const bayer = (x: number, y: number) => {
        let v = 0;
        for (let bit = 0, m = 16; bit < 3; bit++, m >>= 2) {
          const xb = (x >> bit) & 1;
          const yb = (y >> bit) & 1;
          v += m * ((xb ^ yb) * 2 + yb);
        }
        return v / 64 + 1 / 128;
      };
      for (let y = 0; y < H; y++) {
        const t = y / H;
        let k = 1;
        while (k < stops.length - 1 && stops[k][0] < t) k++;
        const [s0, r0, g0, b0] = stops[k - 1];
        const [s1, r1, g1, b1] = stops[k];
        const f = Math.min(1, Math.max(0, (t - s0) / (s1 - s0)));
        const col = [r0 + (r1 - r0) * f, g0 + (g1 - g0) * f, b0 + (b1 - b0) * f].map((v) => v * 255);
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const d = (ink.data[i] / 255) * (ink.data[i + 3] / 255);
          if (d > bayer(x, y)) {
            out.data[i] = col[0];
            out.data[i + 1] = col[1];
            out.data[i + 2] = col[2];
            out.data[i + 3] = 255;
          }
        }
      }
      octx.putImageData(out, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(off, 0, 0, W * c, H * c);
    };

    if (!gl) {
      img.onload = () => !disposed && drawFallback();
      const ro = new ResizeObserver(() => img.naturalWidth && drawFallback());
      ro.observe(canvas);
      return () => {
        disposed = true;
        ro.disconnect();
      };
    }

    // ---------- WebGL path
    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(prog, "a_p");
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("u_res"),
      rect: U("u_rect"),
      cell: U("u_cell"),
      scan: U("u_scan"),
      band: U("u_band"),
      mouse: U("u_mouse"),
      radius: U("u_radius"),
      time: U("u_time"),
      live: U("u_live"),
      dark: U("u_dark"),
    };
    gl.uniform3fv(U("u_c"), new Float32Array(STOPS.flatMap(([, h]) => hex(h))));
    gl.uniform1fv(U("u_s"), new Float32Array(STOPS.map(([s]) => s)));
    // Without an explicit mode, follow the page theme (html[data-theme]).
    const isDark = () => (mode ? mode === "dark" : document.documentElement.dataset.theme === "dark");
    gl.uniform1f(u.dark, isDark() ? 1 : 0);
    gl.uniform1i(U("u_tex"), 0);

    const tex = gl.createTexture();
    let ready = false;
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
      layout();
      kick();
    };

    let last = performance.now();
    const frame = (now: number) => {
      raf = 0;
      if (disposed || !ready) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // ease pointer (snappy position, softer strength)
      const kp = 1 - Math.exp(-dt / 0.08);
      const ks = 1 - Math.exp(-dt / 0.25);
      mouse.x += (mouse.tx - mouse.x) * kp;
      mouse.y += (mouse.ty - mouse.y) * kp;
      mouse.s += (mouse.ts - mouse.s) * ks;

      const H = canvas.height;
      const band = Math.max(48 * dpr, H * 0.08);
      let scan = H + 4 * band;
      if (!revealed) {
        if (started < 0) scan = -band * 2;
        else {
          const t = Math.min(1, Math.max(0, (now - started) / 1000 / duration));
          scan = -band + (H + 4 * band) * easeInOutCubic(t);
          if (t >= 1) revealed = true;
        }
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform4f(u.rect, rect[0], rect[1], rect[2], rect[3]);
      gl.uniform1f(u.cell, Math.max(1, Math.round(cell * dpr)));
      gl.uniform1f(u.scan, scan);
      gl.uniform1f(u.band, band);
      gl.uniform3f(u.mouse, mouse.x, mouse.y, mouse.s);
      gl.uniform1f(u.radius, radius * dpr);
      gl.uniform1f(u.time, now / 1000);
      gl.uniform1f(u.live, reduce || !revealed ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Keep animating while something can change on screen.
      const settling = Math.abs(mouse.ts - mouse.s) > 0.002 || Math.abs(mouse.tx - mouse.x) > 0.5;
      if (visible && (!revealed || !reduce || settling || mouse.s > 0.002)) kick();
    };
    const kick = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && started < 0 && e.intersectionRatio >= 0.2) started = performance.now() + delay * 1000;
        if (visible) {
          last = performance.now();
          kick();
        }
      },
      { threshold: [0, 0.2] },
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      layout();
      kick();
    });
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const b = canvas.getBoundingClientRect();
      const x = (e.clientX - b.left) * dpr;
      const y = (e.clientY - b.top) * dpr;
      const inside = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
      if (inside && mouse.s < 0.01) {
        mouse.x = x;
        mouse.y = y;
      }
      mouse.tx = x;
      mouse.ty = y;
      mouse.ts = inside ? 1 : 0;
      if (visible) kick();
    };
    const onLeave = () => {
      mouse.ts = 0;
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    const themeObserver = new MutationObserver(() => {
      gl.useProgram(prog);
      gl.uniform1f(u.dark, isDark() ? 1 : 0);
      kick();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, mode, cell, duration, delay, align, pad, radius]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
