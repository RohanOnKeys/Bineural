import type { Metadata } from "next";
import { ContactForm } from "@/components/home/contact-form";
import { SiteHeader } from "@/components/site-chrome";
import { FilmDither } from "@/components/film-dither";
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
        <Stage
          word="CONTACT"
          tone="brand"
          layer={<FilmDither src="/plates/band.mp4" label="" words="" turn={-1} fine />}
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
