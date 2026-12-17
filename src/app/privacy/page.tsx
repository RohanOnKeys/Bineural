import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Privacy Policy · Bineural" };

export default function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <Legal title="Privacy Policy" updated="17 December 2026">
      <p>
        This policy explains what information Bineural (“we”, “us”) collects when you visit this website or contact
        us, how we use it, and the choices you have. It covers this website only. If you use our products, the
        agreement for those products sets out how the data in them is handled.
      </p>

      <h2>1. Information we collect</h2>
      <p>
        <strong>When you write to us.</strong> The contact form on this site does not send anything to us by itself: it
        opens your own email app with your message filled in. When you send that email, or write to us directly, we
        receive what you include, such as your name, email address, company and message.
      </p>
      <p>
        <strong>When you browse.</strong> Like any website, our hosting provider receives technical information needed
        to deliver pages to you, such as your IP address, browser type and the pages requested. This is kept in
        server logs for a short time for security and to keep the site running.
      </p>
      <p>
        <strong>Your settings.</strong> If you switch the site to dark mode, that choice is saved in your own browser so
        the site remembers it. It is never sent to us.
      </p>

      <h2>2. Cookies and tracking</h2>
      <p>
        This website does not use advertising or analytics cookies, and we do not track you across other websites.
      </p>

      <h2>3. How we use your information</h2>
      <p>
        We use the information you send us to reply to you, to discuss working together, and to keep a record of our
        conversations. We use technical information only to operate and secure the website. We do not sell your
        information, and we do not use it for advertising.
      </p>

      <h2>4. Sharing</h2>
      <p>
        We share information only with service providers that help us run our business, such as our website host and
        email provider, and only as far as they need it to provide their service to us, or where the law requires
        it.
      </p>

      <h2>5. How long we keep it</h2>
      <p>
        We keep your messages for as long as we need them to deal with your enquiry and any work that follows, and
        then delete them. Server logs are kept only briefly.
      </p>

      <h2>6. Your rights</h2>
      <p>
        You can ask us at any time to see the information we hold about you, to correct it, or to delete it. Write to
        us at {mail} and we will respond within one month.
      </p>

      <h2>7. Links to other websites</h2>
      <p>
        This website links to other websites, such as LinkedIn and X. Their own privacy policies apply when you visit
        them.
      </p>

      <h2>8. Children</h2>
      <p>This website is not directed at children, and we do not knowingly collect information from them.</p>

      <h2>9. Changes to this policy</h2>
      <p>If we change this policy, we will post the new version on this page and update the date above.</p>

      <h2>10. Contact</h2>
      <p>Questions about this policy or your information can be sent to {mail}.</p>
    </Legal>
  );
}
