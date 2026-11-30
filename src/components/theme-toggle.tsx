"use client";

import { useEffect, useId } from "react";

const KEY = "theme";

/** Inline in <head>: sets html[data-theme] before paint so there is no flash. */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${KEY}');var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()`;

/** Flips html[data-theme] and remembers the choice. */
export function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
}

/**
 * Switches between light and dark. The label is CSS-driven from
 * html[data-theme], so server and client markup always match.
 */
export function ThemeToggle() {
  // Follow the system setting until the visitor picks a theme themselves.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(KEY);
      } catch {}
      if (!stored) document.documentElement.dataset.theme = e.matches ? "dark" : "light";
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = toggleTheme;
  // unique per instance: the header and the phone menu each render one
  const maskId = `theme-moon-${useId().replace(/:/g, "")}`;

  // rays of the sun, drawn between radius 7.5 and 10
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const r = (a * Math.PI) / 180;
    return { a, x1: 12 + Math.cos(r) * 7.5, y1: 12 + Math.sin(r) * 7.5, x2: 12 + Math.cos(r) * 10, y2: 12 + Math.sin(r) * 10 };
  });

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label="Toggle dark mode">
      <svg className="theme-icon" viewBox="0 0 24 24" aria-hidden>
        <mask id={maskId}>
          <rect x="-12" y="-12" width="48" height="48" fill="#fff" />
          {/* the shadow that carves the crescent; it slides away to reveal the sun */}
          <circle className="shade" cx="17" cy="7" r="7.5" fill="#000" />
        </mask>
        <circle className="core" cx="12" cy="12" r="8.5" fill="currentColor" mask={`url(#${maskId})`} />
        <g className="rays" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          {rays.map((l) => (
            <line key={l.a} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
          ))}
        </g>
      </svg>
    </button>
  );
}
