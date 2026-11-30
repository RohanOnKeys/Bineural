"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toggleTheme } from "@/components/theme-toggle";

type Item = { href: string; label: string };

/**
 * Phones and small tablets (≤900px), after neuralink.com: a two-line menu
 * button that crosses into an X, opening a full-screen panel under the bar
 * with large links, the contact pill and a light/dark switch.
 */
export function MobileMenu({ items, current }: { items: Item[]; current?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (open) root.dataset.menu = "";
    else delete root.dataset.menu;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      delete root.dataset.menu;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className={open ? "menu-toggle is-open" : "menu-toggle"}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="menu-line" />
        <span className="menu-line" />
      </button>

      <div id="mobile-menu" className="menu-panel" hidden={!open}>
        <div className="menu-links">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className="menu-link"
              aria-current={current === it.href ? "page" : undefined}
              onClick={close}
            >
              {it.label}
            </Link>
          ))}
        </div>
        <Link href="/contact" className="btn menu-cta" onClick={close}>
          Contact
        </Link>
        <button type="button" className="menu-theme" onClick={toggleTheme}>
          <span className="theme-to-dark">Dark mode</span>
          <span className="theme-to-light">Light mode</span>
        </button>
      </div>
    </>
  );
}
