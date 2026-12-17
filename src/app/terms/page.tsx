import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/legal";
import { CONTACT_EMAIL } from "@/content/company";

export const metadata: Metadata = { title: "Terms of Service · Bineural" };

export default function TermsPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <Legal title="Terms of Service" updated="17 December 2026">
      <p>
        These terms apply to your use of this website, operated by Bineural (“we”, “us”). By using the website you
        agree to them. If you do not agree, please do not use the website. Our products and services are provided
        under separate written agreements, which take precedence over these terms where they apply.
      </p>

      <h2>1. Use of the website</h2>
      <p>
        You may use this website to learn about Bineural and to contact us. You agree not to misuse it: for example,
        not to interfere with its operation, try to gain unauthorised access to it, or use it for anything unlawful.
      </p>

      <h2>2. Our content and trademarks</h2>
      <p>
        Bineural, the Bineural name and logo, and all other names, marks and designs of ours shown on this website are
        trademarks of Bineural. The text, design, graphics, animations and other content of the website belong to
        Bineural or to those who have licensed them to us, and are protected by intellectual property laws. You may
        view the website and share links to it, but you may not copy, reproduce, change or use any of it, or any of
        our trademarks, without our written permission.
      </p>

      <h2>3. Information on the website</h2>
      <p>
        The website describes our work in general terms. We try to keep it accurate and up to date, but it is
        provided “as is”, without any warranty, and nothing on it is an offer or a binding commitment. It is not
        medical advice.
      </p>

      <h2>4. Links to other websites</h2>
      <p>
        The website links to websites run by others. We are not responsible for their content or for how they handle
        your information.
      </p>

      <h2>5. Limitation of liability</h2>
      <p>
        To the extent the law allows, Bineural is not liable for any loss or damage arising from your use of this
        website or from relying on its content. Nothing in these terms limits liability that cannot be limited by
        law.
      </p>

      <h2>6. Privacy</h2>
      <p>
        How we handle your information is explained in our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>7. Changes to these terms</h2>
      <p>
        We may update these terms from time to time. The current version is always on this page, with the date it was
        last updated.
      </p>

      <h2>8. Contact</h2>
      <p>Questions about these terms can be sent to {mail}.</p>
    </Legal>
  );
}
