import { HeatmapBg } from "@/components/heatmap-bg";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { PROGRAMMES } from "@/content/company";

export const metadata: Metadata = { title: "Research · Bineural" };

export default function ResearchPage() {
  return (
    <div className="root">
      <HeatmapBg seed={1} />
      <SiteHeader current="research" />
      <main>
        <Stage
          title="An implantable brain–computer interface."
        >
          <p>Electrodes that record from the cortex, software that decodes what they record, and a way to send information back.</p>
        </Stage>

        <section className="run-sec">
          <dl className="facts">
            {PROGRAMMES.map((p) => (
              <div key={p.no}>
                <dt className="caps">{p.title}</dt>
                <dd>{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
