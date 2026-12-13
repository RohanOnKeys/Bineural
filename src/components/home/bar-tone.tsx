"use client";

import { useEffect } from "react";

/**
 * The floating header takes the tone of whatever is under it: pure white type
 * over the dark panels, dark type over the light page (html[data-bar]).
 */
export function BarTone() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const under = document
        .elementsFromPoint(window.innerWidth / 2, 52)
        .find((el) => !el.closest(".bar--float"));
      root.dataset.bar = under?.closest<HTMLElement>("[data-tone]")?.dataset.tone ?? "light";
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
      delete root.dataset.bar;
    };
  }, []);
  return null;
}
