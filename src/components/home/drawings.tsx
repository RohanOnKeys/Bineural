/** Still line drawings for "how it works", in the site green. */

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Many people's responses share one shape. */
export function Backbone() {
  const curve = (k: number, amp: number) => {
    let d = "";
    for (let x = 0; x <= 600; x += 8) {
      const base = Math.sin(x * 0.0168) * 72 + Math.sin(x * 0.0383 + 1) * 40;
      const own = (Math.sin(x * 0.028 + k * 1.9) * 25 + Math.sin(x * 0.066 + k * 3.1) * 14) * amp;
      d += `${x ? "L" : "M"}${x} ${r2(225 + base + own)}`;
    }
    return d;
  };
  return (
    <svg className="draw" viewBox="0 0 600 440" fill="none" aria-hidden>
      {Array.from({ length: 26 }, (_, k) => (
        <path key={k} d={curve(k + 1, 1.6)} className="g-line" opacity={r2(0.2 + (k % 4) * 0.08)} />
      ))}
      <path d={curve(0, 0)} className="g-main" strokeWidth={3.5} />
    </svg>
  );
}

const SOURCES = [
  { label: "Earbuds", y: 72, n: 8, gap: 9, opacity: 0.95 },
  { label: "EEG cap", y: 206, n: 24, gap: 3.6, opacity: 0.6 },
  { label: "ECoG grid", y: 352, n: 48, gap: 2.1, opacity: 0.4 },
];
const SLOTS = 40;

/** Few channels or many, each device's threads are combed into the same even set. */
export function Devices() {
  return (
    <svg className="draw" viewBox="0 0 600 440" fill="none" aria-hidden>
      {SOURCES.map((s) => (
        <g key={s.label} opacity={s.opacity}>
          {Array.from({ length: s.n }, (_, i) => {
            const y0 = r2(s.y + (i - (s.n - 1) / 2) * s.gap);
            const y1 = r2(220 + (Math.round(((i + 0.5) / s.n) * SLOTS - 0.5) - (SLOTS - 1) / 2) * 5);
            return <path key={i} d={`M104 ${y0}H150C300 ${y0} 270 ${y1} 420 ${y1}H600`} className="g-line" />;
          })}
        </g>
      ))}
      {SOURCES.map((s) => (
        <text key={s.label} x={90} y={s.y + 6} textAnchor="end" className="g-text">
          {s.label}
        </text>
      ))}
    </svg>
  );
}

// one ring pattern, set twice: every place on the left has its twin on the right
const PLACES = [1, 2, 3, 4, 5, 6].flatMap((j) =>
  Array.from({ length: j * 6 }, (_, i) => {
    const a = (i / (j * 6)) * Math.PI * 2 + j * 0.26;
    return { x: r2(Math.cos(a) * j * 18), y: r2(Math.sin(a) * j * 18), on: (i + j) % 3 === 0 };
  }),
);

/** Places in the brain, matched to places in a language model that are already there. */
export function Targets() {
  return (
    <svg className="draw" viewBox="0 0 600 440" fill="none" aria-hidden>
      {PLACES.filter((p) => p.on).map((p) => {
        const y = r2(200 + p.y);
        const bow = r2(y + p.y * 0.95);
        return (
          <path key={`${p.x} ${p.y}`} d={`M${r2(118 + p.x)} ${y}C${r2(235 + p.x)} ${bow} ${r2(365 + p.x)} ${bow} ${r2(482 + p.x)} ${y}`} className="g-line" opacity={0.5} />
        );
      })}
      {[118, 482].map((cx) =>
        PLACES.map((p) => (
          <circle key={`${cx} ${p.x} ${p.y}`} cx={r2(cx + p.x)} cy={r2(200 + p.y)} r={p.on ? 4.6 : 2.2} className="g-dot" opacity={p.on ? 1 : 0.5} />
        )),
      )}
      <text x={118} y={372} textAnchor="middle" className="g-text">
        Brain activity
      </text>
      <text x={482} y={372} textAnchor="middle" className="g-text">
        Language model
      </text>
    </svg>
  );
}
