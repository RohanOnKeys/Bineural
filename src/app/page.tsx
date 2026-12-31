/* eslint-disable @next/next/no-img-element -- drawings set in characters, already sized for their place */
import Link from "next/link";
import { ContactForm } from "@/components/home/contact-form";
import { Morph } from "@/components/home/morph";
import { Transitions } from "@/components/home/transitions";
import { Doodle } from "@/components/doodle";
import { FrameDither } from "@/components/frame-dither";
import { Giant } from "@/components/giant";
import { LogoStrip } from "@/components/logo-strip";
import { Scatter } from "@/components/scatter";
import { SiteHeader } from "@/components/site-chrome";

const CARDS = [
  {
    eyebrow: "Why it is needed",
    title: "No two brains",
    text: "Every head answers the same sentence in its own way, so a decoder built for one person has never worked for the next.",
    img: "/plates/card-fox.webp",
    alt: "A human brain seen from above, after Sobotta's atlas of 1908, set in characters",
  },
  {
    eyebrow: "How long it takes",
    title: "Minutes, not hours",
    text: "A new person listens to a few minutes of guided clips. Only a small adapter is trained; the rest already knows brains.",
    img: "/plates/card-porpoise.webp",
    alt: "The phonautograph of 1859, the first machine to record sound, set in characters",
  },
  {
    eyebrow: "What it works with",
    title: "Any device in",
    text: "Earbuds, EEG caps, MEG and ECoG, any channel count and any layout, through the same pipeline and the same calls.",
    img: "/plates/card-cat.webp",
    alt: "Lengths of Hans Berger's first recorded EEG of 1929, stacked as channels, set in characters",
  },
];

const WORKS_WITH = [
  "Earbuds",
  "EEG caps",
  "MEG systems",
  "ECoG grids",
  "ECoG strips",
  "Any channel count",
  "Any layout",
  "Any sampling rate",
];

export default function Home() {
  return (
    <div className="root root--tl">
      <SiteHeader float />
      <Transitions />
      <main>
        <div className="frame">
          <section className="tl-open" data-tone="dark">
            <Morph />
            <Giant text="Bineural" className="hero-giant" />
            <div className="tl-hero">
              <h1 className="sr">Bineural</h1>
              <p className="tl-links">
                <a className="glass" href="#more">
                  learn more
                  <i className="glint" aria-hidden />
                </a>
                <Link className="glass" href="/contact">
                  request access
                  <i className="glint" aria-hidden />
                </Link>
              </p>
            </div>
            <div className="tl-foot">
              <p className="tl-label">Universal calibration for brain–computer interfaces.</p>
              <LogoStrip />
            </div>
          </section>

        </div>

        {/* why: the giant words, three cards below them that turn as you pass, pencil marks */}
        <section id="more" className="fa fa--orange deck" data-tone="dark">
          {/* a whole brain seen from above, slice by slice, held behind it as you pass (frame-dither.tsx) */}
          <div className="deck-film" aria-hidden>
            <FrameDither className="deck-clip" ground="#d0623a" src="/plates/mri-stage.png" narrow={{ src: "/plates/mri-stage-up.png", frames: 50, cols: 320, rows: 500 }} frames={50} cols={640} rows={400} fps={12} gap={false} label="A whole human brain seen from above, slice by slice from the crown down" />
          </div>
            <Giant lines={["Any", "brains"]} className="fa-giant" />
            <ul className="deck-cards">
              {CARDS.map((c, i) => (
                <li key={c.title} style={{ "--i": i } as React.CSSProperties}>
                  <Link className="deck-card" href="/platform">
                    <span className="deck-eyebrow">{c.eyebrow}</span>
                    <img src={c.img} alt={c.alt} width={1200} height={846} />
                    <span className="deck-title">{c.title}</span>
                    <span className="deck-text">{c.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Doodle kind="star" className="deck-star" />
            <Doodle kind="loop" className="deck-loop" />
        </section>

        {/* what it works with: giant words, two columns with a hairline between, a scatter of photographs */}
        <section className="fa fa--slate tl-band" data-tone="dark">
          {/* The MRI clip (mri-head.png, mri-head-wide.png) is from "Parasagittal MRI of human head in patient with
              benign familial macrocephaly prior to brain injury (ANIMATED).gif" by Dwayne Reed, Wikimedia Commons,
              CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). See CREDITS.md. */}
          <div className="deck-film" aria-hidden>
            <FrameDither className="deck-clip" ground="#4c74a3" src="/plates/mri-head-wide.png" narrow={{ src: "/plates/mri-head.png", frames: 40, cols: 320, rows: 500 }} frames={40} cols={640} rows={400} fps={12} gap={false} label="An MRI sweeping through a human head from the side, skull and brain" />
          </div>
          <Giant lines={["Any", "device"]} className="fa-giant" />
          <Scatter
            className="band-scatter"
            shots={[
              { src: "/photos/eeg-headset.webp", alt: "A consumer EEG headset on a display head", x: 56, y: 6, w: 17, r: -5, depth: 1.4, doodle: "spark" },
              { src: "/photos/electrode-cap.webp", alt: "An EEG cap being fitted, its electrodes in rows", x: 74, y: 26, w: 22, r: 4, depth: 0.8, doodle: "loop" },
              { src: "/photos/eeg-orbit.webp", alt: "An astronaut wearing an EEG cap on the International Space Station", x: 60, y: 50, w: 20, r: -3, depth: 1.1 },
            ]}
          />
          <div className="fa-cols">
            <div>
              <p className="fa-label">One pipeline</p>
              <p className="fa-text">
                It takes every channel from every device, tags it with where it sits and what kind of sensor it is,
                and decodes it the same way.
              </p>
              <Link className="fa-link" href="/platform">
                the platform
              </Link>
            </div>
            <ul className="fa-list" aria-label="Works with">
              {WORKS_WITH.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
          <Doodle kind="wave" className="band-wave" />
        </section>

        {/* the way in: giant words on the left, the form on the right */}
        <section id="contact" className="fa fa--rose tl-contact" data-tone="dark">
          <div className="fa-split">
            <div className="fa-split-word">
              <Giant lines={["Write", "to us"]} className="fa-giant" />
              <Doodle kind="loop" className="contact-loop" />
            </div>
            <div className="fa-split-side">
              <p className="fa-text">Get in touch to calibrate your device, add brain features to a product, or talk with our team.</p>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
