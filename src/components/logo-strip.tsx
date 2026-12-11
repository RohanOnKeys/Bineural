/* eslint-disable @next/next/no-img-element -- small static marks; next/image adds nothing here */

type Inst = { src: string; name: string; h: number; word?: boolean };

// `word`: the image is a bare symbol, so the name is set beside it.
const INSTITUTIONS: Inst[] = [
  { src: "/logos/ucl.png", name: "University College London", h: 26 },
  { src: "/logos/stanford-mark.png", name: "Stanford University", h: 26, word: true },
  { src: "/logos/aiims.png", name: "AIIMS Bhubaneswar", h: 28, word: true },
  { src: "/logos/iitdelhi.png", name: "IIT Delhi", h: 28 },
  { src: "/logos/lsu.png", name: "Louisiana State University", h: 32 },
  { src: "/logos/niser.png", name: "NISER Bhubaneswar", h: 26, word: true },
  { src: "/logos/iitism.png", name: "IIT (ISM) Dhanbad", h: 28, word: true },
  { src: "/logos/jeonbuk.png", name: "Jeonbuk National University", h: 26, word: true },
  { src: "/logos/hkust.png", name: "The Hong Kong University of Science and Technology", h: 30 },
];

function Item({ inst, hidden }: { inst: Inst; hidden?: boolean }) {
  return (
    <li aria-hidden={hidden || undefined}>
      <img src={inst.src} alt={inst.word || hidden ? "" : inst.name} style={{ height: inst.h }} />
      {inst.word && <span className="strip-word">{inst.name}</span>}
    </li>
  );
}

/** The colleges our researchers come from, rolling past in a band (a second copy makes the loop seamless). */
export function LogoStrip({ label, band }: { label: string; band?: boolean }) {
  return (
    <section className={band ? "strip strip--band" : "strip"} aria-label={label}>
      <p className="strip-label">{label}</p>
      <div className="strip-window">
        <ul className="strip-track">
          {INSTITUTIONS.map((i) => (
            <Item key={i.src} inst={i} />
          ))}
          {INSTITUTIONS.map((i) => (
            <Item key={`${i.src}-copy`} inst={i} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
