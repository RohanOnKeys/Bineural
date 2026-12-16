"use client";

import { useEffect } from "react";
import { setVar } from "@/lib/kept";

/**
 * The way into the footer: as it rises from the bottom of the window to sit fully in view, --dusk
 * goes from 0 to 1, the light page darkens into the footer's dark and the section just above it
 * fades out (globals.css).
 */
export function BarTone() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const foot = document.querySelector<HTMLElement>(".site-footer")?.getBoundingClientRect();
      const dusk = foot ? Math.min(1, Math.max(0, (window.innerHeight - foot.top) / Math.max(1, foot.height))) : 0;
      setVar(root, "--dusk", dusk.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.style.removeProperty("--dusk");
    };
  }, []);
  return null;
}
