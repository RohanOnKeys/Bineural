import type { Metadata } from "next";
import { Closing, CodeSection } from "@/components/home/sections";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CAPABILITIES, DELIVERABLES } from "@/content/company";

export const metadata: Metadata = { title: "Platform · Bineural" };

export default function PlatformPage() {
  return (
    <div className="root">
      <SiteHeader float current="platform" />
      <main>
        <Stage plate="platform" title="Universal calibration for brain–computer interfaces.">
          <p>
            Three things, one API. The same calls work whether the signal comes from an earbud, an EEG cap or a
            thousand-electrode grid.
          </p>
        </Stage>

        <section className="run-sec">
          <dl className="facts">
            {CAPABILITIES.map((f) => (
              <div key={f.title}>
                <dt className="caps">{f.title}</dt>
                <dd>{f.text}</dd>
              </div>
            ))}
          </dl>
          <dl className="facts">
            {DELIVERABLES.map((f) => (
              <div key={f.title}>
                <dt className="caps">{f.title}</dt>
                <dd>{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="home-body">
          <CodeSection />
        </div>
        <Closing />
      </main>
    </div>
  );
}
