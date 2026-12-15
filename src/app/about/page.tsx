import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES } from "@/content/company";

export const metadata: Metadata = { title: "About · Bineural" };

export default function AboutPage() {
  return (
    <div className="root">
      <SiteHeader float current="about" />
      <main>
        {/* The MRI clip (mri-head.png, mri-head-wide.png, about.webp) is dithered from "Parasagittal MRI of human head
            in patient with benign familial macrocephaly prior to brain injury (ANIMATED).gif" by Dwayne Reed,
            Wikimedia Commons, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). See CREDITS.md. */}
        <Stage
          plate="about"
          clip={{ src: "/plates/mri-head-wide.png", narrow: { src: "/plates/mri-head.png", frames: 40, cols: 320, rows: 500 }, frames: 40, cols: 640, rows: 400, fps: 12, gap: false, label: "An MRI sweeping through a human head from the side, skull and brain, dithered" }}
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
