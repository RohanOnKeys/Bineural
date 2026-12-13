"use client";

import { useEffect } from "react";

/**
 * Scroll transitions for the landing, after tacitlabs.co:
 * - the opening fades and sinks back as you leave it (--out, 0 to 1);
 * - the dark frame's bottom corners widen as it leaves the window (--seam);
 * - the band's words fade as the contact section comes up (--band-out);
 * - every [data-appear] block rises softly into place the first time it is seen.
 * With reduced motion nothing moves and everything is simply there.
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
    const frame = document.querySelector<HTMLElement>(".frame");
    const band = document.querySelector<HTMLElement>(".tl-band");
    const contact = document.querySelector<HTMLElement>(".tl-contact");
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const vh = window.innerHeight;
        if (open) open.style.setProperty("--out", clamp(window.scrollY / (open.offsetHeight * 0.85)).toFixed(3));
        // from the frame's bottom at the foot of the window to 35% down it
        if (frame) frame.style.setProperty("--seam", clamp((vh - frame.getBoundingClientRect().bottom) / (vh * 0.65)).toFixed(3));
        // from the contact section's top at 95% of the window to halfway up it
        if (band && contact)
          band.style.setProperty("--band-out", clamp((vh * 0.95 - contact.getBoundingClientRect().top) / (vh * 0.45)).toFixed(3));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("resize", onScroll);
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("can-appear");
    };
  }, []);
  return null;
}
