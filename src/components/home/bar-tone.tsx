"use client";

import { useEffect } from "react";

/**
 * The floating header takes the tone of whatever is under it: white type over the
 * dark and coloured panels, sage over the light page and panels (html[data-bar]).
 *
 * It also runs the way into the footer: as the footer rises from the bottom of the
 * window to sit fully in view, --dusk goes from 0 to 1, the light page darkens into
 * the footer's dark and the section just above it fades out (globals.css).
 */
export function BarTone() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      let dusk = 0;
      const foot = document.querySelector<HTMLElement>(".site-footer");
      if (foot) {
        const b = foot.getBoundingClientRect();
        dusk = Math.min(1, Math.max(0, (window.innerHeight - b.top) / Math.max(1, b.height)));
      }
      root.style.setProperty("--dusk", dusk.toFixed(3));
      const under = document
        .elementsFromPoint(window.innerWidth / 2, 52)
        .find((el) => !el.closest(".bar--float"));
      const src = under?.closest<HTMLElement>("[data-tone]");
      let tone = src?.dataset.tone ?? "light";
      // in dark mode the page itself is dark; only the panels that hold a pale picture stay light
      if (root.dataset.theme === "dark" && tone === "light" && !under?.closest(".frame, .stage:not(.stage--light)")) tone = "dark";
      // the page behind turns dark on the way into the footer, but a light section with its own ground ([data-solid]) does not
      root.dataset.bar = tone === "light" && dusk > 0.5 && !src?.hasAttribute("data-solid") ? "dark" : tone;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // the theme toggle changes what is dark, so look again when it flips
    const mo = new MutationObserver(onScroll);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      delete root.dataset.bar;
      root.style.removeProperty("--dusk");
    };
  }, []);
  return null;
}
