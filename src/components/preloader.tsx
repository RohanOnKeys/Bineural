"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { LogoMark } from "@/components/logo-mark";

/**
 * The first thing a visitor sees, until the site has loaded: a plain sage field, with the mark
 * centred a little above the middle. Played by CSS before any script: the real mark, then the mark
 * drawn eighteen ways (/plates/preload-marks.png, design/preloader/marks.py), round again. Once
 * everything is in, at the mark's next turn, it holds a moment, the green fades, the mark moves up
 * into the header's place at the top left, and the site is there underneath. Only on a full load:
 * moving between pages never shows it again.
 */

const BEAT = 220; // one frame (globals.css, preload-pics and preload-logo)
const ROUND = BEAT * 19; // the real logo, then the eighteen drawn ones
const HOLD = 450; // how long the closing logo shows before it leaves
const AT_LEAST = ROUND; // one full round, then the logo again, then it goes home
const AT_MOST = 12000; // a page that never finishes still opens
const HOME = 900; // the mark travelling to the header

type Phase = "wait" | "rest" | "home" | "gone";

export function Preloader() {
  preload("/plates/preload-marks.png", { as: "image", fetchPriority: "high" });

  const [phase, setPhase] = useState<Phase>("wait");
  const root = useRef<HTMLDivElement>(null);

  // when to open: the page fully loaded, and the mark gone round once
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false;
    let leaving = false;
    const timers: number[] = [];
    const later = (ms: number, then: () => void) => timers.push(window.setTimeout(() => !dead && then(), Math.max(0, ms)));

    const open = () => {
      if (still) {
        setPhase("home");
        later(500, () => setPhase("gone"));
        return;
      }
      const r = root.current;
      const from = r?.querySelector(".preload__rim")?.getBoundingClientRect();
      const to = document.querySelector("header .brand-mark")?.getBoundingClientRect();
      if (!r || !from || !to) return setPhase("gone");
      r.style.setProperty("--to-x", `${to.left - from.left}px`);
      r.style.setProperty("--to-y", `${to.top - from.top}px`);
      r.style.setProperty("--to-s", (to.width / from.width).toFixed(4));
      setPhase("home");
      later(HOME, () => setPhase("gone"));
    };

    // the round opens on the logo: catch it there, hold it a moment, then leave
    const onLogo = () => {
      if (leaving) return;
      leaving = true;
      const run = root.current?.querySelector(".preload__rim")?.getAnimations()[0];
      if (still || !run) return open();
      const t = Number(run.currentTime ?? 0) % ROUND;
      later(t < BEAT - 40 ? 0 : ROUND - t, () => {
        setPhase("rest");
        later(HOLD, open);
      });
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
      <div className="preload__sun" />
      <LogoMark className="preload__rim" />
    </div>
  );
}
