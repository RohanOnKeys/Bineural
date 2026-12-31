import type { Metadata } from "next";
import { FilmDither } from "@/components/film-dither";
import { Giant } from "@/components/giant";
import { Scatter } from "@/components/scatter";
import { ScanPortrait } from "@/components/scan-portrait";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES, FOUNDERS, TEAM_LINE } from "@/content/company";

export const metadata: Metadata = { title: "About · Bineural" };

const ICONS = {
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
};

export default function AboutPage() {
  return (
    <div className="root">
      <SiteHeader float current="about" />
      <main>
        <Stage
          word="ABOUT"
          tone="green"
          layer={<FilmDither src="/plates/neurons.mp4" label="Neurons drifting past, dithered" />}
          title="The calibration layer for brain–computer interfaces."
        >
          <p className="wide-only">One pipeline for every device, and a few minutes of guided calibration for every person.</p>
        </Stage>

        <section className="fa fa--slate story" data-tone="dark">
          <Giant lines={["Our", "story"]} className="fa-giant story-giant giant--black" />
          <Scatter
            className="story-scatter"
            shots={[
              { src: "/photos/eeg-cap.webp", alt: "Electrodes of an EEG cap on a forehead", x: 56, y: 68, w: 19, r: -4, depth: 0.5, doodle: "loop" },
              { src: "/photos/mri-scanner.webp", alt: "Two researchers preparing a person for an MRI scan", x: 77, y: 74, w: 19, r: 3, depth: 0.3, doodle: "spark" },
            ]}
          />
          <div className="story-rows">
            <div className="story-row">
              <p className="fa-label">The name</p>
              <p className="fa-text">
                The name is the junction we work at, between carbon and silicon: living neurons on one side, electronics
                on the other.
              </p>
            </div>
            {AUDIENCES.map((f) => (
              <div key={f.title} className="story-row">
                <p className="fa-label">{f.title}</p>
                <p className="fa-text">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* each founder: the first name very large, then the portrait and a few words; every second one mirrored */}
        <section className="team" data-tone="dark" aria-labelledby="team-title">
          {/* Pexels video 14683946 (free licence), dithered; see CREDITS.md */}
          <FilmDither src="/plates/founders.mp4" label="" words=".team-head, .founder h3, .founder-photo, .founder-words" header={false} behind={0.2} shape={4 / 3} />
          <div className="team-head">
            <h2 id="team-title">Founders</h2>
            {TEAM_LINE && <p>{TEAM_LINE}</p>}
          </div>
          {FOUNDERS.map((f) => (
            <article key={f.first} className="founder">
              <h3>{f.first}</h3>
              <div className="founder-row">
                <ScanPortrait src={f.photo} name={f.name} />
                <div className="founder-words">
                  <p className="founder-name">{f.name}</p>
                  <p className="founder-role">{f.role}</p>
                  {f.bio && <p className="founder-bio">{f.bio}</p>}
                  <p className="founder-links">
                    {(["linkedin", "x"] as const).map((site) => (
                      <a key={site} href={f[site]} target="_blank" rel="noopener noreferrer" aria-label={`${f.name} on ${site === "x" ? "X" : "LinkedIn"}`}>
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                          <path d={ICONS[site]} />
                        </svg>
                      </a>
                    ))}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
