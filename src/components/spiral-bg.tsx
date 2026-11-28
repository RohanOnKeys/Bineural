"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page background: the golden (Fibonacci) spiral with its construction
 * squares, drawing itself forever, plus a fan of spirals that leave its pen
 * and diverge as they grow. The view zooms steadily into the spiral's
 * eye; because the spiral is self-similar (every four squares it repeats at
 * φ⁴ the size) the zoom loops seamlessly. A pen draws each quarter-arc and its
 * square as they grow out of the centre.
 */

const PHI = (1 + Math.sqrt(5)) / 2;
const N = 46; // squares generated (inner ones are sub-pixel)

const STOPS: [number, number[]][] = [
  [0.0, [76, 122, 216]],
  [0.3, [104, 131, 217]],
  [0.5, [161, 131, 192]],
  [0.68, [223, 121, 134]],
  [0.85, [242, 119, 104]],
  [1.0, [250, 83, 45]],
];
const grad = (t: number, a: number) => {
  t = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  const f = (t - s0) / (s1 - s0);
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};

type Sq = { x: number; y: number; s: number; cx: number; cy: number; a0: number; a1: number };

// golden-rectangle subdivision: cut a square off the left, top, right, bottom in turn;
// each square holds one quarter-circle of the spiral
const build = () => {
  const out: Sq[] = [];
  let x = 0;
  let y = 0;
  let w = PHI;
  let h = 1;
  for (let i = 0; i < N; i++) {
    const d = i % 4;
    if (d === 0) {
      out.push({ x, y, s: h, cx: x + h, cy: y + h, a0: Math.PI, a1: Math.PI * 1.5 });
      x += h;
      w -= h;
    } else if (d === 1) {
      out.push({ x, y, s: w, cx: x, cy: y + w, a0: -Math.PI / 2, a1: 0 });
      y += w;
      h -= w;
    } else if (d === 2) {
      out.push({ x: x + w - h, y, s: h, cx: x + w - h, cy: y, a0: 0, a1: Math.PI / 2 });
      w -= h;
    } else {
      out.push({ x, y: y + h - w, s: w, cx: x + w, cy: y + h - w, a0: Math.PI / 2, a1: Math.PI });
      h -= w;
    }
  }
  // the spiral's eye: where the subdivision converges
  return { sq: out, ex: x + w / 2, ey: y + h / 2 };
};

export function SpiralBg() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { sq, ex, ey } = build();

    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let dark = document.documentElement.dataset.theme === "dark";
    let eyeX = 0;
    let eyeY = 0;


    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const wide = W > 820;
      eyeX = wide ? W * 0.66 : W * 0.5;
      eyeY = wide ? H * 0.52 : H * 0.42;
    };

    const SECS_PER_SQUARE = 2.4;
    // which way the spiral turns going outward (from square 1 to square 0)
    const HAND = (() => {
      const c = (q: Sq) => Math.atan2(q.cy + q.s * Math.sin(q.a0) - ey, q.cx + q.s * Math.cos(q.a0) - ex);
      let d = c(sq[0]) - c(sq[1]);
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d >= 0 ? 1 : -1;
    })();
    // growth rates of the fanned spirals (tighter and looser than the golden one)
    const FAN = [0.16, 0.2, 0.245, 0.37, 0.45, 0.55, 0.68];

    const draw = (ms: number) => {
      const t = ms / 1000;
      const diag = Math.hypot(W, H);
      // base scale: square 0 is far bigger than the screen; grows by φ per square, loops every 4
      const S0 = diag * Math.pow(PHI, 3);
      const k = (t / SECS_PER_SQUARE) % 4;
      const scale = S0 * Math.pow(PHI, k);
      const s0 = Math.min(W, H) * 0.07; // arcs start drawing at this size…
      const s1 = s0 * PHI; // …and are complete one square later
      const big = Math.log(diag * 1.2);
      const small = Math.log(s0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round";
      const sqStroke = dark ? "rgba(236,235,230,0.13)" : "rgba(23,24,27,0.12)";

      // the main golden spiral, with its construction squares
      const ARMS = 1;
      let penX = NaN;
      let penY = NaN;
      for (let arm = 0; arm < ARMS; arm++) {
        const main = arm === 0;
        ctx.save();
        ctx.translate(eyeX, eyeY);
        ctx.rotate((arm / ARMS) * Math.PI * 2);
        ctx.translate(-eyeX, -eyeY);
        for (let i = 0; i < N; i++) {
          const q = sq[i];
          const size = q.s * scale;
          if (size > diag * 2.2) continue; // far outside the screen
          if (size < s0) break; // not drawn yet (all further squares are smaller)
          const f = Math.min(1, (size - s0) / (s1 - s0));
          const ease = 1 - Math.pow(1 - f, 2);
          const X = (px: number) => eyeX + (px - ex) * scale;
          const Y = (py: number) => eyeY + (py - ey) * scale;

          if (main) {
            // construction square, fading in as its arc is drawn
            ctx.globalAlpha = ease;
            ctx.strokeStyle = sqStroke;
            ctx.lineWidth = 1;
            ctx.strokeRect(X(q.x), Y(q.y), size, size);
          }

          // the arc, coloured by its size on screen (small = blue, large = orange)
          const tone = (Math.log(size) - small) / (big - small);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = grad(tone, (dark ? 0.75 : 0.85) * (main ? 1 : 0.7));
          ctx.lineWidth = main ? 1.4 : 1;
          const end = q.a0 + (q.a1 - q.a0) * ease;
          ctx.beginPath();
          ctx.arc(X(q.cx), Y(q.cy), size, q.a0, end);
          ctx.stroke();

          // the pen
          if (f < 1) {
            const px = X(q.cx) + Math.cos(end) * size;
            const py = Y(q.cy) + Math.sin(end) * size;
            if (main) {
              penX = px;
              penY = py;
            }
            ctx.fillStyle = dark ? "#f5f4f0" : "#17181b";
            ctx.beginPath();
            ctx.arc(px, py, main ? 2.4 : 1.8, 0, Math.PI * 2);
            ctx.fill();
            if (main) {
              ctx.strokeStyle = grad(tone, 0.5);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(px, py, 6, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }

      // a fan of spirals that all leave the main arm's pen and diverge: each
      // grows at its own rate, so the tails spread apart as they wind outward
      if (!Number.isNaN(penX)) {
        const rhoRef = Math.hypot(penX - eyeX, penY - eyeY);
        const aRef = Math.atan2(penY - eyeY, penX - eyeX);
        ctx.lineWidth = 1;
        for (const b of FAN) {
          ctx.beginPath();
          ctx.moveTo(penX, penY);
          let prevTone = -1;
          for (let beta = 0.04; ; beta += 0.04) {
            const rho = rhoRef * Math.exp(b * beta);
            const a = aRef + HAND * beta;
            const x = eyeX + Math.cos(a) * rho;
            const y = eyeY + Math.sin(a) * rho;
            ctx.lineTo(x, y);
            // colour by size on screen, like the main spiral, in short runs
            const tone = Math.min(1, Math.max(0, (Math.log(rho) - small) / (big - small)));
            if (prevTone < 0) prevTone = tone;
            if (tone - prevTone > 0.06 || rho > diag * 1.3) {
              ctx.strokeStyle = grad((tone + prevTone) / 2, dark ? 0.55 : 0.65);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(x, y);
              prevTone = tone;
            }
            if (rho > diag * 1.3) break;
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      draw(ms);
    };

    const themeObs = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      if (reduce) draw(0);
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onResize = () => {
      resize();
      if (reduce) draw(0);
    };
    window.addEventListener("resize", onResize);
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduce) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);

    resize();
    if (reduce) draw(0);
    else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      themeObs.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} className="neural-bg" aria-hidden />;
}
