"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { LogoMark } from "@/components/logo-mark";

/**
 * The first thing a visitor sees, until the site has loaded: a plain sage field, with the mark
 * centred a little above the middle. It swaps, played by CSS before any script, between the whole
 * mark and a brain, an orchid and a pair of kidney beans (/plates/preload-sun.png,
 * design/preloader/sun.py). Once everything is in, the green fades, the mark moves up into the
 * header's place at the top left, and the site is there underneath. Only on a full load: moving
 * between pages never shows it again.
 */

const AT_LEAST = 2400; // one full round of the mark, then it goes home
const AT_MOST = 12000; // a page that never finishes still opens
const HOME = 900; // the mark travelling to the header

type Phase = "wait" | "home" | "gone";

export function Preloader() {
  preload("/plates/preload-sun.png", { as: "image", fetchPriority: "high" });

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

    const loaded = () => later(Math.min(Math.max(0, AT_LEAST - performance.now()), AT_MOST - performance.now()), open);
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    later(AT_MOST - performance.now(), open);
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
