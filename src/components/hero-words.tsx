"use client";

import { useEffect, useRef } from "react";

/**
 * Headline reveal: the key words come up first, the rest follow from a faint
 * start. Renders plain text on the server; the motion is added on the client.
 */
export function HeroWords({ text, keys }: { text: string; keys: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h = ref.current;
    if (!h || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const keySet = new Set(keys.map(norm));
    h.textContent = "";
    const words: HTMLSpanElement[] = [];
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        h.append(part);
        continue;
      }
      const s = document.createElement("span");
      s.textContent = part;
      s.style.opacity = "0";
      h.append(s);
      words.push(s);
    }
    const ease = "cubic-bezier(.5, 1, .89, 1)";
    const key = words.filter((w) => keySet.has(norm(w.textContent || "")));
    const rest = words.filter((w) => !key.includes(w));
    const anims: Animation[] = [];
    rest.forEach((w) =>
      anims.push(w.animate([{ opacity: 0 }, { opacity: 0.18 }], { duration: 300, delay: Math.random() * 600, fill: "both", easing: ease })),
    );
    key.forEach((w, i) =>
      anims.push(w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250 + i * 110, fill: "both", easing: ease })),
    );
    const t = 250 + key.length * 110 + 450;
    rest.forEach((w, i) =>
      anims.push(w.animate([{ opacity: 0.18 }, { opacity: 1 }], { duration: 500, delay: t + i * 26, fill: "both", easing: ease })),
    );
    return () => {
      anims.forEach((a) => a.cancel());
      h.textContent = text;
    };
  }, [text, keys]);

  return <h1 ref={ref}>{text}</h1>;
}
