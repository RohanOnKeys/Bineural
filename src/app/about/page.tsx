import type { Metadata } from "next";
import { Actions, Cells, Figure, Sheet, Split } from "@/components/blocks";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES, MEDIA } from "@/content/company";

export const metadata: Metadata = { title: "About · Bineural" };

export default function AboutPage() {
  return (
    <div className="root">
      <SiteHeader current="about" />
      <main>
        <Stage title="The calibration layer for brain–computer interfaces." video={MEDIA.scan}>
          <p>Brains differ, devices differ and signals drift. Bineural makes decoders that adapt to each person in minutes, on whatever hardware they use.</p>
        </Stage>

        <Sheet>
          <Split title="Between carbon and silicon.">
            <p>
              The name is the junction we work at: living neurons on one side, electronics on the other. Every new
              device and every new person used to mean hours of calibration and a decoder built from scratch.
            </p>
            <p>
              Bineural replaces that with one pipeline for every device and a few minutes of guided calibration for
              every person.
            </p>
          </Split>
          <Figure pic={MEDIA.profile} />
          <Cells label="Built for" items={AUDIENCES} />
          <Actions
            items={[
              { href: "/platform", label: "See the platform" },
              { href: "/contact", label: "Talk to us", ghost: true },
            ]}
          />
        </Sheet>
      </main>
    </div>
  );
}
