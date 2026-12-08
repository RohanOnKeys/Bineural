"use client";

import { useState } from "react";
import { Blast } from "@/components/home/blast";
import { Code } from "@/components/home/code";
import { Backbone, Devices, Targets } from "@/components/home/drawings";
import { EXAMPLES, PARTS } from "@/content/company";

// in the order of PARTS
const DRAWINGS = [Backbone, Devices, Targets, Blast];

/** The four parts as a plain list; the open one shows its text and its drawing. */
export function Parts() {
  const [on, setOn] = useState(PARTS.length - 1); // opens on the calibration loop
  const Drawing = DRAWINGS[on];
  return (
    <div className="duo parts">
      <div>
        <h2>
          It already knows brains. <br />
          It only has to learn yours.
        </h2>
        <ul className="parts-list">
          {PARTS.map((p, i) => (
            <li key={p.title} className={i === on ? "is-on" : undefined}>
              <button type="button" aria-expanded={i === on} onClick={() => setOn(i)}>
                {p.title}
              </button>
              <div className="parts-text">
                <p>{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="parts-art">
        <Drawing />
      </div>
    </div>
  );
}

/** Three short listings, set straight on the page. */
export function Listings() {
  const [on, setOn] = useState(0);
  return (
    <div className="listings">
      <div className="listings-pick">
        {EXAMPLES.map((e, i) => (
          <button key={e.label} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>
            {e.label}
          </button>
        ))}
      </div>
      {/* all three share one grid cell, so switching never moves the page */}
      <div className="listings-all">
        {EXAMPLES.map((e, i) => (
          <div key={e.label} className={i === on ? "is-on" : undefined} inert={i !== on}>
            <Code src={e.src} />
          </div>
        ))}
      </div>
    </div>
  );
}
