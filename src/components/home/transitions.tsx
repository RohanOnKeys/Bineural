"use client";

import { useEffect } from "react";

/**
 * Scroll transitions for the landing, after tacitlabs.co: the opening fades and
 * sinks back as you leave it (its --out runs 0 to 1), and every [data-appear]
 * block rises into place the first time it comes into view. With reduced motion
 * nothing moves and everything is simply there.
 */
export function Transitions() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.classList.add("can-appear");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    document.querySelectorAll("[data-appear]").forEach((el) => io.observe(el));

    const open = document.querySelector<HTMLElement>(".tl-open");
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!open) return;
        const out = Math.min(1, Math.max(0, window.scrollY / (open.offsetHeight * 0.85)));
        open.style.setProperty("--out", out.toFixed(3));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("can-appear");
    };
  }, []);
  return null;
}
