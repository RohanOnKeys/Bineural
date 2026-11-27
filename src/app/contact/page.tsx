import { SpiralBg } from "@/components/spiral-bg";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Contact · Bineural" };

export default function ContactPage() {
  return (
    <div className="root">
      <SpiralBg />
      <SiteHeader current="contact" />
      <main>
        <Stage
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
