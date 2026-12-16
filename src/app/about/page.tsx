import type { Metadata } from "next";
import { FilmDither } from "@/components/film-dither";
import { ScanPortrait } from "@/components/scan-portrait";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES, FOUNDERS, TEAM_LINE } from "@/content/company";

export const metadata: Metadata = { title: "About · Bineural" };

export default function AboutPage() {
  return (
    <div className="root">
      <SiteHeader float current="about" />
      <main>
        <Stage
          layer={<FilmDither src="/plates/neurons.mp4" label="Neurons drifting past, dithered" />}
          title="The calibration layer for brain–computer interfaces."
        >
          <p className="wide-only">One pipeline for every device, and a few minutes of guided calibration for every person.</p>
        </Stage>

        <section className="run-sec">
          <div className="run">
            <p>
              The name is the junction we work at, between carbon and silicon: living neurons on one side, electronics
              on the other.
            </p>
          </div>
          <dl className="facts">
            {AUDIENCES.map((f) => (
              <div key={f.title}>
                <dt className="caps">{f.title}</dt>
                <dd>{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* each founder: the first name very large, then the portrait and a few words; every second one mirrored */}
        <section className="team" data-tone="dark" aria-labelledby="team-title">
          <div className="team-head">
            <h2 id="team-title">Who we are</h2>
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
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
