import { Actions, Cards, Section, Split } from "@/components/blocks";
import { LogoStrip } from "@/components/logo-strip";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Slider } from "@/components/slider";
import { Stage } from "@/components/stage";
import { CONTACT_EMAIL, MEDIA } from "@/content/company";

export default function Home() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <Stage title="A working brain decoder in minutes, not hours." video={MEDIA.listening}>
          <Actions items={[{ href: "/platform", label: "See the platform →" }]} />
        </Stage>

        <Section>
          <Split title="Universal calibration for every brain and every device.">
            <p>
              Bineural turns brain signals into a working decoder for each new person. A few minutes of guided
              listening replaces hours of calibration, on earbuds, EEG caps, MEG or ECoG.
            </p>
            <p>
              One pipeline, one API, and a decoder that already understands brains in general, so it only has to learn
              what is different about you.
            </p>
          </Split>
        </Section>

        <Section title="How it works">
          <Slider
            slides={[
              {
                pic: MEDIA.headband,
                statement: "Calibrated in minutes, not hours.",
                name: "Calibrate",
                caption: "Two to five minutes of a guided task, such as listening to short clips.",
              },
              {
                pic: MEDIA.eegExam,
                statement: "Brain signal in, meaning out.",
                name: "Decode",
                caption: "What the person heard, the speaker they attend to, or the intended word or command.",
              },
              {
                pic: MEDIA.earbud,
                statement: "Every decode, checked against the person.",
                name: "Encode",
                caption: "Predicts each user's brain response to score decodes and choose the best calibration clips.",
              },
            ]}
          />
        </Section>

        <Section title="Built for">
          <Cards
            items={[
              { pic: MEDIA.session, title: "Research labs", href: `mailto:${CONTACT_EMAIL}`, link: "Request access" },
              { pic: MEDIA.profile, title: "Device makers", href: "/platform", link: "Explore the platform" },
            ]}
          />
        </Section>

        <LogoStrip label="Researchers from" />
      </main>
      <SiteFooter />
    </div>
  );
}
