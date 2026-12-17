"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { LogoMark } from "@/components/logo-mark";

/**
 * The first thing a visitor sees, until the site has loaded: a plain sage field, with the mark
 * centred a little above the middle. Played by CSS before any script: the real mark, then a brain,
 * a leaf skeleton and a circuit brain (/plates/preload-pics.png, design/preloader/sun.py), round
 * again. Once everything is in, at the mark's next turn, the green fades, the mark moves up into the
 * header's place at the top left, and the site is there underneath. Only on a full load: moving
 * between pages never shows it again.
 */

const ROUND = 2400; // logo, brain, leaf, circuit (globals.css, preload-pics and preload-logo)
const BEAT = ROUND / 4;
const HOLD = 450; // how long the closing logo shows before it leaves
const AT_LEAST = ROUND; // one full round, then the logo again, then it goes home
const AT_MOST = 12000; // a page that never finishes still opens
const HOME = 900; // the mark travelling to the header

type Phase = "wait" | "home" | "gone";

export function Preloader() {
  preload("/plates/preload-pics.png", { as: "image", fetchPriority: "high" });

  const [phase, setPhase] = useState<Phase>("wait");
  const root = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);

  // when to open: the page fully loaded, and the mark gone round once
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
      const from = s.getBoundingClientRect(), to = mark.getBoundingClientRect();
      r.style.setProperty("--to-x", `${to.left - from.left}px`);
      r.style.setProperty("--to-y", `${to.top - from.top}px`);
      r.style.setProperty("--to-s", (to.width / from.width).toFixed(4));
      setPhase("home");
      later(HOME, () => setPhase("gone"));
    };

    // the round opens on the logo: leave from there, once it has shown for a moment
    const onLogo = () => {
      const run = root.current?.querySelector(".preload__rim")?.getAnimations()[0];
      if (still || !run) return open();
      const t = Number(run.currentTime ?? 0) % ROUND;
      later(t < BEAT - 100 ? HOLD - t : ROUND - t + HOLD, open);
    };
    const loaded = () => later(Math.min(Math.max(0, AT_LEAST - performance.now()), AT_MOST - performance.now()), onLogo);
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    later(AT_MOST - performance.now(), onLogo);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("load", loaded);
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div ref={root} className="preload" data-phase={phase} aria-hidden>
      <div className="preload__ground" />
      <div ref={sun} className="preload__sun" />
      <LogoMark className="preload__rim" />
    </div>
  );
}
