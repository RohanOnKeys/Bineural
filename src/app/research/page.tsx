import { BgPlates } from "@/components/bg-plates";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { PROGRAMMES } from "@/content/company";

export const metadata: Metadata = { title: "Research · Bineural" };

export default function ResearchPage() {
  return (
    <div className="root">
      <BgPlates scene="research" />
      <SiteHeader current="research" />
      <main>
        <Stage
          plate={{ src: "/plates/purkinje.png", alt: "A Purkinje neuron from the cerebellum, drawn in coloured dots.", cell: 2 }}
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
