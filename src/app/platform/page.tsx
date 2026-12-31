import type { Metadata } from "next";
import { Doodle } from "@/components/doodle";
import { Giant } from "@/components/giant";
import { Closing, HowSection } from "@/components/home/sections";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CAPABILITIES } from "@/content/company";

const SHOTS = [
  { src: "/photos/eeg-experiment.webp", alt: "A participant in an EEG cap at a screen during an experiment" },
  { src: "/photos/bci-experiment.webp", alt: "A brain–computer interface experiment: a lit EEG cap before a grid on a screen and the recording beside it" },
  { src: "/photos/mri-slice.webp", alt: "An MRI slice of a human brain" },
];

export const metadata: Metadata = { title: "Platform · Bineural" };

export default function PlatformPage() {
  return (
    <div className="root">
      <SiteHeader float current="platform" />
      <main>
        <Stage
          word="PLATFORM"
          tone="orange"
          plate="platform"
          clip={{ src: "/plates/mri-stage.png", narrow: { src: "/plates/mri-stage-up.png", frames: 50, cols: 320, rows: 500 }, frames: 50, cols: 640, rows: 400, fps: 12, gap: false, label: "A whole human brain seen from above, slice by slice from the crown down, dithered" }}
          title="Universal calibration for brain–computer interfaces."
        >
          <p className="wide-only">
            Three things, one API. The same calls work whether the signal comes from an earbud, an EEG cap or a
            thousand-electrode grid.
          </p>
        </Stage>

        {/* the three things, each its own coloured sheet: the word huge, a photograph tilted over it, the words in columns */}
        {CAPABILITIES.map((f, i) => (
          <section key={f.title} className={`fa fa--${["slate", "rose", "brand"][i]} cap`} data-tone="dark">
            <Giant text={f.title} className={i % 2 ? "fa-giant" : "fa-giant giant--black"} />
            <figure className="cap-shot" style={{ "--r": `${[-4, 3, -2][i]}deg` } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed photograph */}
              <img src={SHOTS[i].src} alt={SHOTS[i].alt} />
              <Doodle kind={(["star", "neuron", "spark"] as const)[i]} className="cap-doodle" />
            </figure>
            <div className="fa-cols">
              <div>
                <p className="fa-label">{f.title}</p>
                <p className="fa-big">{f.line}</p>
              </div>
              <p className="fa-text">{f.text}</p>
            </div>
          </section>
        ))}

        <div className="home-body">
          <HowSection />
        </div>
        <Closing />
      </main>
    </div>
  );
}
