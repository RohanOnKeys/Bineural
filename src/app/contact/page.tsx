import type { Metadata } from "next";
import { ContactForm } from "@/components/home/contact-form";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Contact · Bineural" };

/**
 * Laid out like Platform: the heading beside a head scan with a line under it, then
 * two columns, the words on the left and the form on the right. On phones they stack,
 * with the form straight after the words.
 */
export default function ContactPage() {
  return (
    <div className="root">
      <SiteHeader float current="contact" />
      <main>
        {/* The MRI clip (mri-head.png, mri-head-wide.png, about.webp) is dithered from "Parasagittal MRI of human head
            in patient with benign familial macrocephaly prior to brain injury (ANIMATED).gif" by Dwayne Reed,
            Wikimedia Commons, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). See CREDITS.md. */}
        <Stage
          word="CONTACT"
          tone="slate"
          plate="about"
          clip={{ src: "/plates/mri-head-wide.png", narrow: { src: "/plates/mri-head.png", frames: 40, cols: 320, rows: 500 }, frames: 40, cols: 640, rows: 400, fps: 12, gap: false, label: "An MRI sweeping through a human head from the side, skull and brain, dithered" }}
          title="Contact us."
        >
          <p>Tell us which device you use and what you want to decode.</p>
        </Stage>

        <div className="home-body" data-tone="light">
          <section className="sec duo ct">
            <div className="say">
              <h2>Write to us.</h2>
              <p>
                We will reply with how calibration would work for your device, what a session looks like for a new
                user, and what we need from you to start.
              </p>
            </div>
            <div className="ct-form">
              <ContactForm />
            </div>
            <dl className="how">
              <div>
                <dt>What to include</dt>
                <dd>Your device, how many channels it has, and what you want to decode.</dd>
              </div>
              <div>
                <dt>Who it is for</dt>
                <dd>Research labs, product teams and implant teams are all welcome.</dd>
              </div>
              <div>
                <dt>Write directly</dt>
                <dd>
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
