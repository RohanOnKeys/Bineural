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

export function LogoStrip({ label }: { label: string }) {
  return (
    <section className="strip" aria-label={label}>
      <div className="strip-in">
        <p className="caps strip-label">{label}</p>
        <ul className="strip-list">
          {INSTITUTIONS.map((i) => (
            <li key={i.src}>
              <img src={i.src} alt={i.word ? "" : i.name} style={{ height: i.h }} />
              {i.word && <span className="strip-word">{i.name}</span>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
