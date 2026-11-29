import type { Metadata } from "next";
import { Actions, Cells, Figure, Section, Split } from "@/components/blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CAPABILITIES, DELIVERABLES, MEDIA, PARTS, SIGNALS } from "@/content/company";

export const metadata: Metadata = {
  title: "Platform · Bineural",
  description: "Universal fast calibration for brain–computer interfaces: any device, any user, a working decoder in minutes.",
};

export default function PlatformPage() {
  return (
    <div className="root">
      <SiteHeader current="platform" />
      <main>
        <Stage title="Universal calibration for brain–computer interfaces." video={MEDIA.analysis}>
          <Actions items={[{ href: "/contact", label: "Request access →" }]} />
        </Stage>

        <Section>
          <Split title="Three things, one API.">
            <p>
              Calibrate a new user, decode their brain activity, and predict how their brain will respond. The same
              calls work whether the signal comes from an earbud, an EEG cap or a thousand-electrode grid.
            </p>
          </Split>
          <Cells items={CAPABILITIES} />
        </Section>

        <Section>
          <Figure pic={MEDIA.session} />
        </Section>

        <Section title="How it works">
          <Cells items={PARTS} cols={2} />
        </Section>

        <Section title="Works with">
          <Cells items={SIGNALS} />
        </Section>

        <Section title="What you get">
          <Cells items={DELIVERABLES} />
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
