"use client";

import { useEffect } from "react";

/**
 * Every section after a page's first comes up like a sheet laid over the one before, which stays
 * pinned while it is covered: it comes up tilted a few degrees and settles flat as it reaches its
 * place (after follow.art, which the owner sent). --rise runs from 1 (still below, tilted) to 0 (in place); --view tells every section
 * where it is in the window, for photographs and cards that drift and turn. Nothing moves with
 * reduced motion.
 */
export function Sheets() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    // the values live in a style sheet of their own, one rule per section, never on the page's own elements,
    // so nothing here can clash with the markup React hydrates
    const sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    const rule = (i: number) => {
      while (sheet.cssRules.length <= i) sheet.insertRule(`main > :nth-child(${sheet.cssRules.length + 1}) {}`, sheet.cssRules.length);
      return (sheet.cssRules[i] as CSSStyleRule).style;
    };
    const update = () => {
      raf = 0;
      const vh = window.innerHeight, all = [...document.querySelectorAll<HTMLElement>("main > *")];
      const boxes = all.map((s, i) => {
        const b = s.getBoundingClientRect(), shift = (Number(rule(i).getPropertyValue("--rise")) || 0) * vh * 0.16;
        return { top: b.top - shift, height: b.height };
      });
      all.forEach((_, i) => {
        const { top, height } = boxes[i], r = rule(i);
        // --view: where the section is, -1 below the window to 1 above it, for things drifting at their own pace
        const view = Math.min(1.5, Math.max(-1.5, (vh / 2 - (top + height / 2)) / vh)).toFixed(3);
        if (r.getPropertyValue("--view") !== view) r.setProperty("--view", view);
        // each section stays pinned once its foot reaches the window's foot, and the next slides up over it
        const stick = `${Math.min(0, vh - all[i].offsetHeight)}px`;
        if (r.getPropertyValue("--stick") !== stick) r.setProperty("--stick", stick);
        if (i === 0) return; // the first section of a page never rises
        const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.75))); // in when its top is a quarter up the window
        const rise = (1 - p * p * (3 - 2 * p)).toFixed(3);
        if (r.getPropertyValue("--rise") !== rise) r.setProperty("--rise", rise);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // only once the page has come to life, so the server's markup and the browser's still agree
    let begun = false;
    const begin = () => {
      if (begun) return;
      begun = true;
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    };
    if (document.readyState === "complete") requestAnimationFrame(() => requestAnimationFrame(begin));
    else window.addEventListener("load", begin, { once: true });
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== sheet);
      window.removeEventListener("load", begin);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return null;
}
