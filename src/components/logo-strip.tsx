/* eslint-disable @next/next/no-img-element -- small static marks; next/image adds nothing here */

type Inst = { src: string; name: string; word?: boolean };

// `word`: the image is a bare symbol, so the name is set beside it.
const INSTITUTIONS: Inst[] = [
  { src: "/logos/ucl.png", name: "University College London" },
  { src: "/logos/stanford-mark.png", name: "Stanford University", word: true },
  { src: "/logos/aiims.png", name: "AIIMS Bhubaneswar", word: true },
  { src: "/logos/iitdelhi.png", name: "IIT Delhi" },
  { src: "/logos/lsu.png", name: "Louisiana State University" },
  { src: "/logos/niser.png", name: "NISER Bhubaneswar", word: true },
  { src: "/logos/iitism.png", name: "IIT (ISM) Dhanbad", word: true },
  { src: "/logos/jeonbuk.png", name: "Jeonbuk National University", word: true },
  { src: "/logos/hkust.png", name: "The Hong Kong University of Science and Technology" },
];

function Item({ inst, hidden }: { inst: Inst; hidden?: boolean }) {
  return (
    <li aria-hidden={hidden || undefined}>
      <img src={inst.src} alt={inst.word || hidden ? "" : inst.name} />
      {inst.word && <span>{inst.name}</span>}
    </li>
  );
}

/** The colleges our researchers come from, rolling past on the opening's caption line (a second copy makes the loop seamless). */
export function LogoStrip() {
  return (
    <section className="strip" aria-label="Universities">
      <ul className="strip-track">
        {INSTITUTIONS.map((i) => (
          <Item key={i.src} inst={i} />
        ))}
        {INSTITUTIONS.map((i) => (
          <Item key={`${i.src}-copy`} inst={i} hidden />
        ))}
      </ul>
    </section>
  );
}
