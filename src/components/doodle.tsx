"use client";

import { useEffect, useRef } from "react";

/** Pencil marks by the pictures, drawn on as they come into view (never arrows: the owner removed them all). */
const PATHS = {
  loop: "M14 58 C10 30 40 12 68 17 C92 22 98 50 84 68 C68 88 28 92 14 74 C5 60 20 40 48 37",
  star: "M50 6 C53 20 55 30 58 41 C70 41 82 41 93 43 C83 50 73 56 64 61 C68 72 71 82 75 93 C66 86 58 79 50 73 C42 79 34 86 25 93 C29 82 32 72 36 61 C27 56 17 50 7 43 C18 41 30 41 42 41 C45 30 47 20 50 6",
  spark: "M50 5 C52 35 58 45 95 50 C58 55 52 65 50 95 C48 65 42 55 5 50 C42 45 48 35 50 5",
  swoosh: "M6 68 C30 56 60 50 95 48 M14 82 C40 72 70 66 92 64",
  squiggle: "M4 52 C14 28 26 74 36 50 S56 28 66 50 S86 72 96 50",
  neuron: "M42 50 A8 8 0 1 0 58 50 A8 8 0 1 0 42 50 M58 50 C70 48 80 40 92 30 M42 50 C30 54 20 62 8 72 M50 42 C52 30 47 18 54 6 M50 58 C46 70 52 82 46 94 M80 40 C84 46 90 48 96 46",
  wave: "M2 50 C8 50 10 30 14 30 S20 70 24 70 S30 22 34 22 S40 78 44 78 S50 38 54 38 S60 60 64 60 S70 44 74 44 S80 54 84 54 S92 50 98 50",
};

export type DoodleKind = keyof typeof PATHS;

export function Doodle({ kind, className = "", style }: { kind: DoodleKind; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      svg.dataset.drawn = "1";
      io.disconnect();
    }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(svg);
    return () => io.disconnect();
  }, []);
  return (
    <svg ref={ref} className={`doodle ${className}`} style={style} viewBox="0 0 100 100" aria-hidden>
      <path d={PATHS[kind]} pathLength={1} />
    </svg>
  );
}
