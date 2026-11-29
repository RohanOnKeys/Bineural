import type { Metadata } from "next";
import { Actions, Cells, Section, Split } from "@/components/blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { AUDIENCES, CONTACT_EMAIL, MEDIA } from "@/content/company";

export const metadata: Metadata = { title: "Contact · Bineural" };

export default function ContactPage() {
  return (
    <div className="root">
      <SiteHeader current="contact" />
      <main>
        <Stage title="Write to us." image={MEDIA.eegExam.src}>
          <Actions items={[{ href: `mailto:${CONTACT_EMAIL}`, label: "Email us →" }]} />
        </Stage>

        <Section>
          <Split title="Tell us your device and what you want to decode.">
            <p>
              Research labs, wearable makers and implant teams use Bineural to get a working decoder for each new
              person in minutes. Write to us and we will set you up.
            </p>
            <p className="contact-mail">
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
          </Split>
        </Section>

        <Section title="Who we work with">
          <Cells items={AUDIENCES} />
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
