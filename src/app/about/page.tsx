import type { Metadata } from "next";
import { FilmDither } from "@/components/film-dither";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES } from "@/content/company";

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
      </main>
    </div>
  );
}
