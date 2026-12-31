"use client";

import { useEffect, useRef, useState } from "react";
import { Giant } from "@/components/giant";

type Step = { title: string; text: string };
// a photograph on each card, step by step
const SHOTS = ["/photos/mri-slice.webp", "/photos/eeg-headset.webp", "/photos/bci-experiment.webp", "/photos/electrode-cap.webp"];
const TONES = ["var(--brand)", "var(--slate)", "var(--rose)", "var(--orange)"];

/**
 * Steps told by a card that turns over as you scroll (after follow.art, which the owner sent): the
 * section holds still while the card flips from one step to the next, the step's words beside it and
 * a row of fine ticks along the foot filling in as you go. Phones stack the card over the words.
 */
export function TurningCards({ steps, heading, line }: { steps: Step[]; heading: React.ReactNode; line: string }) {
  const ref = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const sec = ref.current, flip = card.current;
    if (!sec || !flip) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, was = -1;
    const update = () => {
      raf = 0;
      const b = sec.getBoundingClientRect(), run = Math.max(1, b.height - window.innerHeight);
      const p = Math.min(0.9999, Math.max(0, -b.top / run)) * steps.length, i = Math.floor(p), f = p - i;
      // each step holds, then the card turns over in the last third of it
      const turn = still || i >= steps.length - 1 ? 0 : Math.max(0, (f - 0.66) / 0.34);
      const eased = turn * turn * (3 - 2 * turn);
      flip.style.setProperty("--turn", `${(eased * 180).toFixed(1)}deg`);
      sec.style.setProperty("--done", (p / steps.length).toFixed(4));
      if (i !== was) {
        was = i;
        setAt(i);
      }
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
  }, [steps.length]);

  const next = Math.min(at + 1, steps.length - 1);
  const face = (i: number, back?: boolean) => (
    <div className={back ? "turn-face turn-face--back" : "turn-face"} style={{ background: TONES[i % TONES.length] }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed photograph */}
      <img className="turn-shot" src={SHOTS[i % SHOTS.length]} alt="" />
      <span className="turn-foot">
        <span className="turn-title">{steps[i].title}</span>
        <span className="turn-num">{i + 1}</span>
      </span>
    </div>
  );
  return (
    <section ref={ref} className="turning" style={{ height: `${steps.length * 85 + 30}svh` } as React.CSSProperties}>
      <div className="turning-hold">
        <div className="turning-words">
          <h2>{heading}</h2>
          <p className="turning-line">{line}</p>
          <div className="turning-step" key={at}>
            <p className="turning-count">
              Step {at + 1} of {steps.length}
            </p>
            <p className="turning-title">{steps[at].title}</p>
            <p className="turning-text">{steps[at].text}</p>
          </div>
        </div>
        <div className="turning-stage" aria-hidden>
          <Giant text="How" className="turn-giant" />
          <div ref={card} className="turn-card">
            {face(at)}
            {face(next, true)}
          </div>
        </div>
        <div className="turning-ticks" aria-hidden>
          {Array.from({ length: 64 }, (_, i) => (
            <span key={i} style={{ "--i": i / 64 } as React.CSSProperties} />
          ))}
        </div>
      </div>
    </section>
  );
}
