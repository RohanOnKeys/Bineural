import type { Metadata } from "next";
import { Actions, Cells, Figure, Sheet, Split } from "@/components/blocks";
import { SiteHeader } from "@/components/site-chrome";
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
          <p>One API that adapts a decoder to a new person in minutes, on any device that records the brain.</p>
        </Stage>

        <Sheet>
          <Split title="Three things, one API.">
            <p>
              Calibrate a new user, decode their brain activity, and predict how their brain will respond. The same
              calls work whether the signal comes from an earbud, an EEG cap or a thousand-electrode grid.
            </p>
          </Split>
          <Cells items={CAPABILITIES} />
          <Figure pic={MEDIA.session} />
        </Sheet>

        <Sheet>
          <Split title="How it works.">
            <p>
              A decoder that already understands brains in general, a target space shared by every user, and a
              calibration loop that only learns what is different about each person.
            </p>
          </Split>
          <Cells items={PARTS} cols={2} />
        </Sheet>

        <Sheet>
          <Cells label="Works with" items={SIGNALS} />
          <Cells label="What you get" items={DELIVERABLES} />
          <Actions
            items={[
              { href: "/contact", label: "Request access" },
              { href: "/about", label: "About Bineural", ghost: true },
            ]}
          />
        </Sheet>
      </main>
    </div>
  );
}
