import { BgPlates } from "@/components/bg-plates";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Contact · Bineural" };

export default function ContactPage() {
  return (
    <div className="root">
      <BgPlates scene="contact" />
      <SiteHeader current="contact" />
      <main>
        <Stage
          plate={{ src: "/plates/cor.png", alt: "A human heart, front view, drawn in coloured dots.", cell: 2 }}
          title="Write to us."
        >
          <p>We want to hear from clinicians, neuroscientists and engineers, and from anyone living with paralysis.</p>
          <p className="mail">
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </Stage>
      </main>
    </div>
  );
}
