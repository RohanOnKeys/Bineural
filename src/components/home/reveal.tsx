"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

type Part = string | { text: string; href: string };

/**
 * A statement that holds the screen while you scroll past it, lighting up word
 * by word. Before the script runs (and with reduced motion) it is simply lit.
 */
export function Reveal({
  parts,
  align,
  id,
}: {
  parts: Part[];
  align: "center" | "left";
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = ref.current;
    if (!sec || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const words = [...sec.querySelectorAll<HTMLElement>(".rv-w")];
    let raf = 0, was = -1;
    const update = () => {
      raf = 0;
      const b = sec.getBoundingClientRect();
      const run = Math.max(1, b.height - window.innerHeight);
      const p = Math.min(
        1,
        Math.max(0, (-b.top + window.innerHeight * 0.35) / run),
      );
      const lit = Math.ceil(p * words.length * 1.25);
      if (lit === was) return;
      was = lit;
      words.forEach((w, i) => w.classList.toggle("is-dim", i >= lit));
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
    };
  }, []);

  const words = (text: string, key: string) =>
    text.split(/(\s+)/).map((w, i) =>
      /^\s+$/.test(w) || !w ? (
        w
      ) : (
        <span key={`${key}-${i}`} className="rv-w">
          {w}
        </span>
      ),
    );

  return (
    <section
      ref={ref}
      id={id}
      className={`reveal reveal--${align}`}
      data-tone="dark"
    >
      <p>
        {/* one inline run inside the centring box, so the spaces between words survive */}
        <span>
          {parts.map((p, i) =>
            typeof p === "string" ? (
              words(p, String(i))
            ) : (
              <Link key={i} href={p.href}>
                {words(p.text, String(i))}
              </Link>
            ),
          )}
        </span>
      </p>
    </section>
  );
}
