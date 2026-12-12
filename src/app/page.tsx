/* eslint-disable @next/next/no-img-element -- drawings set in characters, already sized for their place */
import Link from "next/link";
import { ContactForm } from "@/components/home/contact-form";
import { NodeCluster } from "@/components/home/node-cluster";
import { Reveal } from "@/components/home/reveal";
import { Transitions } from "@/components/home/transitions";
import { LogoStrip } from "@/components/logo-strip";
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
      <SiteHeader float landing />
      <Transitions />
      <main>
        {/* one dark frame holds the opening and the two statements */}
        <div className="frame">
          <section className="tl-open" data-tone="dark">
            <NodeCluster />
            <div className="tl-hero">
              <h1>Inference from brain, in minutes.</h1>
              <p className="tl-links">
                <a href="#more">
                  learn more <span aria-hidden>↓</span>
                </a>
                <a href="#contact">
                  request access <span aria-hidden>↓</span>
                </a>
              </p>
            </div>
            <div className="tl-foot">
              <p className="tl-label">Universal calibration for brain–computer interfaces.</p>
              <Link className="tl-card" href="/platform">
                <span className="tl-card-thumb">
                  <img src="/plates/card-porpoise.webp" alt="" width={1200} height={846} />
                </span>
                <span className="tl-card-text">
                  <span>
                    The platform <span aria-hidden>↗</span>
                  </span>
                  <span className="tl-card-sub">One API for every device</span>
                </span>
              </Link>
            </div>
          </section>

          <Reveal
            id="more"
            align="center"
            parts={["Every brain is different, so every decoder has had to start from scratch."]}
          />
          <Reveal
            align="left"
            parts={[
              "Bineural builds decoders that already understand brains in general, so they only learn what is different about you, from ",
              { text: "a few minutes of guided listening", href: "/platform" },
              ", on ",
              { text: "earbuds, EEG caps, MEG or ECoG", href: "/platform" },
              ", through ",
              { text: "one API", href: "/platform" },
              ".",
            ]}
          />
        </div>

        <section className="cards" data-tone="light">
          <ul>
            {CARDS.map((c, i) => (
              <li key={c.title} data-appear style={{ "--delay": `${i * 90}ms` } as React.CSSProperties}>
                <p className="card-eyebrow">{c.eyebrow}</p>
                <Link className="card" href="/platform">
                  <span className="card-thumb">
                    <img src={c.img} alt={c.alt} width={1200} height={846} />
                  </span>
                  <h2>
                    <span className="card-title">{c.title}</span> <span aria-hidden>↗</span>
                  </h2>
                  <p>{c.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="tl-band" data-tone="dark">
          <div className="tl-band-grid">
            <div className="tl-band-intro" data-appear>
              <p>
                One pipeline takes every channel from every device, tags it with where it sits and what kind of sensor
                it is, and decodes it the same way.
              </p>
              <Link className="tl-small" href="/platform">
                <span className="card-title">the platform</span> <span aria-hidden>↗</span>
              </Link>
            </div>
            <ul className="tl-band-list" aria-label="Works with" data-appear style={{ "--delay": "120ms" } as React.CSSProperties}>
              {WORKS_WITH.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contact" className="tl-contact" data-tone="light">
          <div className="tl-contact-in">
            <h2 data-appear>Get in touch to calibrate your device, add brain features to a product, or talk with our team.</h2>
            <div data-appear style={{ "--delay": "100ms" } as React.CSSProperties}>
              <ContactForm />
            </div>
          </div>
        </section>

        <LogoStrip label="Researchers from" band />
      </main>
    </div>
  );
}
