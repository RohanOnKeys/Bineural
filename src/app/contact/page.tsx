import type { Metadata } from "next";
import { ContactForm } from "@/components/home/contact-form";
import { SiteHeader } from "@/components/site-chrome";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Contact · Bineural" };

/**
 * A huge dithered picture with the words cut by its bottom edge, then a white block
 * with the headline, a few mono lines, a word on what to send, and the form. The
 * footer comes after a long scroll.
 */
export default function ContactPage() {
  return (
    <div className="root">
      <SiteHeader float current="contact" />
      <main>
        <section className="ct-hero" data-tone="dark">
          <h1 className="ct-word">Contact us</h1>
        </section>

        <section className="ct-body" data-tone="light" data-solid>
          <h2>Write to us.</h2>
          <p className="ct-lines" aria-hidden>
            <span>Your device.</span>
            <span>What you want to decode.</span>
            <span>A decoder for every user.</span>
          </p>
          <p className="ct-text">
            Tell us which device you use, how many channels it has and what you want to decode. We will reply with how
            calibration would work for it, what a session looks like for a new user, and what we need from you to start.
            Research labs, product teams and implant teams are all welcome.
          </p>
          <div className="ct-form">
            <ContactForm />
            <p className="ct-mail">
              Or write directly: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
