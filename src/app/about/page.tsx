import type { Metadata } from "next";
import { Actions, Cells, Figure, Section, Split } from "@/components/blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES, MEDIA } from "@/content/company";

export const metadata: Metadata = { title: "About · Bineural" };

export default function AboutPage() {
  return (
    <div className="root">
      <SiteHeader current="about" />
      <main>
        <Stage title="The calibration layer for brain–computer interfaces." video={MEDIA.city}>
          <Actions items={[{ href: "/platform", label: "See the platform →" }]} />
        </Stage>

        <Section>
          <Split title="Between carbon and silicon.">
            <p>
              The name is the junction we work at: living neurons on one side, electronics on the other. Brains
              differ, devices differ and signals drift, so every new device and every new person used to mean hours of
              calibration and a decoder built from scratch.
            </p>
            <p>
              Bineural replaces that with one pipeline for every device and a few minutes of guided calibration for
              every person.
            </p>
          </Split>
        </Section>

        <Section>
          <Figure pic={MEDIA.profile} />
        </Section>

        <Section title="Built for">
          <Cells items={AUDIENCES} />
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
