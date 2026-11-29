"use client";

import Image from "next/image";
import { useState } from "react";

export type Slide = {
  pic: { src: string; w: number; h: number; alt: string };
  statement: string;
  name: string;
  caption: string;
};

/** Image on the left, a large statement on the right, counter and arrows below. */
export function Slider({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const s = slides[i];
  const go = (d: number) => setI((v) => (v + d + slides.length) % slides.length);

  return (
    <div className="slider" aria-roledescription="carousel">
      <div className="slide" aria-live="polite">
        <div className="slide-img">
          <Image key={s.pic.src} src={s.pic.src} alt={s.pic.alt} width={s.pic.w} height={s.pic.h} sizes="(max-width: 820px) 100vw, 50vw" />
        </div>
        <div className="slide-text">
          <p className="slide-statement">{s.statement}</p>
          <p className="slide-name">{s.name}</p>
          <p className="slide-caption">{s.caption}</p>
        </div>
      </div>
      <div className="slider-controls">
        <p className="slider-count">
          <span>{i + 1}</span> / {slides.length}
        </p>
        <div className="slider-arrows">
          <button type="button" className="round-btn" onClick={() => go(-1)} aria-label="Previous">
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
          <button type="button" className="round-btn" onClick={() => go(1)} aria-label="Next">
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
