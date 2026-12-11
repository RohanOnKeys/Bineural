import Link from "next/link";
import { BarTone } from "@/components/home/bar-tone";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { CONTACT_EMAIL } from "@/content/company";

const NAV = [
  { href: "/platform", label: "platform" },
  { href: "/about", label: "about" },
  { href: "/contact", label: "contact" },
] as const;

type Section = "platform" | "about" | "contact";

function Nav({ current, landing }: { current?: Section; landing?: boolean }) {
  return (
    <nav className="nav" aria-label="Site">
      {NAV.map((n) =>
        // on the landing, contact is the form further down the page
        landing && n.href === "/contact" ? (
          <a key={n.href} href="#contact">
            {n.label} <span aria-hidden>↓</span>
          </a>
        ) : (
          <Link key={n.href} href={n.href} aria-current={current && n.href === `/${current}` ? "page" : undefined}>
            {n.label} <span aria-hidden>↗</span>
          </Link>
        ),
      )}
    </nav>
  );
}

export function SiteHeader({ current, float, landing }: { current?: Section; float?: boolean; landing?: boolean }) {
  return (
    <header className={float ? "bar bar--float" : "bar"}>
      {float && <BarTone />}
      <Link className="brand" href="/" aria-label="Bineural, home">
        <LogoMark className="brand-mark" />
        <span>Bineural</span>
      </Link>
      <div className="bar-end">
        <Nav current={current} landing={landing} />
        <ThemeToggle />
      </div>
    </header>
  );
}

/** On every page: the root layout renders it. Small mono columns and a small brain set in characters. */
export function SiteFooter() {
  return (
    <footer className="site-footer" data-tone="dark">
      <div className="foot-grid">
        <Link className="foot-head" href="/">
          Bineural <span aria-hidden>→</span>
        </Link>
        <ul>
          <li>
            <Link href="/platform">platform ↗</Link>
          </li>
          <li>
            <Link href="/about">about ↗</Link>
          </li>
          <li>
            <Link href="/contact">contact ↗</Link>
          </li>
          <li>careers</li>
          <li>updates</li>
        </ul>
        <p className="foot-head">
          Social networks <span aria-hidden>→</span>
        </p>
        <ul>
          <li>
            <a href="https://x.com/BineuralAI" target="_blank" rel="noopener noreferrer">
              x ↗
            </a>
          </li>
          <li>
            <a href="https://www.linkedin.com/company/bineural_org" target="_blank" rel="noopener noreferrer">
              linkedin ↗
            </a>
          </li>
          <li>instagram</li>
          <li>youtube</li>
        </ul>
        <p className="foot-head">
          Legal <span aria-hidden>→</span>
        </p>
        <ul>
          <li>privacy policy</li>
          <li>terms of use</li>
        </ul>

        <p className="foot-head foot-row2">
          E-mail <span aria-hidden>→</span>
        </p>
        <p className="foot-row2">
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL} ↗</a>
        </p>
        <p className="foot-head foot-row2">
          <a href={`mailto:${CONTACT_EMAIL}`}>
            Request access <span aria-hidden>→</span>
          </a>
        </p>
        <p className="foot-row2">© Bineural 2026</p>
      </div>
      <div className="foot-art-box" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- one fixed-size picture */}
        <img className="foot-art" src="/plates/footer-ascii.webp" alt="" width={756} height={428} />
      </div>
    </footer>
  );
}
