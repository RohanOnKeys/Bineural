"use client";

import { useEffect } from "react";

const KEY = "theme";

/** Inline in <head>: sets html[data-theme] before paint so there is no flash. */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${KEY}');var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()`;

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

  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    // the droid's head only leans when the visitor rolls it, not on page load
    root.dataset.rolling = "";
    window.setTimeout(() => delete root.dataset.rolling, 800);
    root.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  };

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label="Toggle dark mode">
      {/* the open side of the track: a sun in light mode, a moon in dark mode */}
      <svg className="toggle-sun" viewBox="0 0 10 10" aria-hidden>
        <circle cx="5" cy="5" r="2.2" fill="currentColor" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line
            key={a}
            x1={5 + Math.cos((a * Math.PI) / 180) * 3.4}
            y1={5 + Math.sin((a * Math.PI) / 180) * 3.4}
            x2={5 + Math.cos((a * Math.PI) / 180) * 4.6}
            y2={5 + Math.sin((a * Math.PI) / 180) * 4.6}
            stroke="currentColor"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        ))}
      </svg>
      <svg className="toggle-moon" viewBox="0 0 10 10" aria-hidden>
        <path d="M6.6 1.2a4 4 0 1 0 2.2 6.4A3.3 3.3 0 0 1 6.6 1.2Z" fill="currentColor" />
      </svg>

      {/* the droid: a ball body that rolls, a dome head that leans */}
      <span className="droid" aria-hidden>
        <svg className="droid-head" viewBox="0 0 14 9">
          <path d="M1 9a6 6 0 0 1 12 0Z" fill="#f4f4f2" />
          <rect x="1" y="7.6" width="12" height="1.4" fill="#e8603a" />
          <circle cx="8.6" cy="4.6" r="1.6" fill="#111214" />
          <circle cx="9" cy="4.2" r="0.45" fill="#f4f4f2" />
          <line x1="4.4" y1="3.4" x2="4.4" y2="0.4" stroke="#f4f4f2" strokeWidth="0.6" strokeLinecap="round" />
        </svg>
        <svg className="droid-body" viewBox="0 0 22 22">
          <circle cx="11" cy="11" r="10.5" fill="#f4f4f2" />
          {/* panel rings in the accent colour */}
          <circle cx="11" cy="11" r="5" fill="none" stroke="#e8603a" strokeWidth="1.6" />
          <circle cx="11" cy="11" r="2" fill="#e8603a" />
          <circle cx="3.6" cy="6" r="2.2" fill="none" stroke="#e8603a" strokeWidth="1.2" />
          <circle cx="17.6" cy="16.4" r="2.2" fill="none" stroke="#e8603a" strokeWidth="1.2" />
          <path d="M11 0.5v3M11 18.5v3M0.5 11h3M18.5 11h3" stroke="#9a9aa0" strokeWidth="0.8" />
        </svg>
      </span>
    </button>
  );
}
