import { Actions, Cells, Gallery, Sheet, Split } from "@/components/blocks";
import { LogoStrip } from "@/components/logo-strip";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CAPABILITIES, MEDIA } from "@/content/company";

export default function Home() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <Stage title="A working brain decoder in minutes, not hours." video={MEDIA.listening}>
          <p>
            Bineural is universal calibration for brain–computer interfaces. Any device, any user: a few minutes of
            guided listening and the decoder is ready.
          </p>
          <Actions
            items={[
              { href: "/platform", label: "See the platform" },
              { href: "/contact", label: "Request access", ghost: true },
            ]}
          />
        </Stage>
        <Sheet>
          <Split title="One pipeline for every brain and every device.">
            <p>
              Earbuds, EEG caps, MEG and ECoG grids all go through the same model. A new user only adds what is
              different about them, so calibration takes minutes instead of hours.
            </p>
          </Split>
          <Cells items={CAPABILITIES} />
        </Sheet>
        <Sheet>
          <Split title="Whatever records the brain.">
            <p>
              Headbands, earbuds, clinical EEG and implanted grids each give a different signal. Bineural turns every
              one of them into the same decoder, tuned to the person wearing it.
            </p>
          </Split>
          <Gallery
            items={[
              { ...MEDIA.headband, caption: "EEG headbands" },
              { ...MEDIA.earbud, caption: "Earbuds" },
              { ...MEDIA.eegExam, caption: "Clinical EEG" },
            ]}
          />
        </Sheet>
        <LogoStrip label="Researchers from" />
      </main>
    </div>
  );
}
