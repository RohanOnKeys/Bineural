"use client";

import { useState } from "react";
import { Code } from "@/components/home/code";
import { EXAMPLES } from "@/content/company";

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
