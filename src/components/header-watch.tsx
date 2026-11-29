"use client";

import { useEffect } from "react";

/**
 * Marks the page once the dark opening band has scrolled away, so the fixed
 * header switches from light-on-video to dark on a frosted bar.
 */
export function HeaderWatch() {
  useEffect(() => {
    const stage = document.querySelector(".stage");
    const root = document.documentElement;
    if (!stage) {
      root.dataset.solid = "";
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) delete root.dataset.solid;
        else root.dataset.solid = "";
      },
      { rootMargin: "-80px 0px 0px 0px" },
    );
    io.observe(stage);
    return () => {
      io.disconnect();
      delete root.dataset.solid;
    };
  }, []);
  return null;
}
