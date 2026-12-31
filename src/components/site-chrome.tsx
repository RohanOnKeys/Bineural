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

function Row({ current, ghost }: { current?: Section; ghost?: boolean }) {
  const brand = (
    <>
      <LogoMark className="brand-mark" />
      <span className="brand-name">Bineural</span>
    </>
  );
  const on = (href: string) => (current && href === `/${current}` ? ("page" as const) : undefined);
  return (
    <>
      {ghost ? (
        <a className="brand">{brand}</a>
      ) : (
        <Link className="brand" href="/" aria-label="Bineural, home">
          {brand}
        </Link>
      )}
      <div className="bar-end">
        <div className="nav" {...(ghost ? {} : { role: "navigation", "aria-label": "Site" })}>
          {NAV.map((n) =>
            ghost ? (
              <a key={n.href} aria-current={on(n.href)}>
                {n.label}
              </a>
            ) : (
              <Link key={n.href} href={n.href} aria-current={on(n.href)}>
                {n.label}
              </Link>
            ),
          )}
        </div>
        {ghost ? <a className="bar-cta">Request access</a> : <Link className="bar-cta" href="/contact">Request access</Link>}
      </div>
    </>
  );
}

// The floating header's letters are the opposite of whatever passes right behind them, dot by dot.
// The real row inverts it; three copies laid exactly over it, never seen or read as such, take the
// colour out and stretch the contrast, so it ends up white over the sage and the dark parts and
// black over the light ones (blend modes in globals.css).
const OPPOSITE = ["grey", "lift", "deepen"] as const;

export function SiteHeader({ current, float }: { current?: Section; float?: boolean }) {
  return (
    <>
      <header className={float ? "bar bar--float" : "bar"}>
        {float && <BarTone />}
        <Row current={current} />
      </header>
      {float &&
        OPPOSITE.map((step) => (
          <div key={step} className={`bar bar--float bar--${step}`} aria-hidden inert>
            <Row current={current} ghost />
          </div>
        ))}
    </>
  );
}

// the footer's columns, as on most company sites: a heading, then its links
const FOOT = [
  {
    title: "Company",
    links: [
      { label: "Platform", href: "/platform" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Request access", href: "/contact" },
    ],
  },
  {
    title: "Social",
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/company/bineural_org" },
      { label: "X", href: "https://x.com/BineuralAI" },
      { label: "Email", href: `mailto:${CONTACT_EMAIL}` },
    ],
  },
  {
    title: "Terms & Policies",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];

/** On every page: the root layout renders it. Columns of links and a line of small print; nothing more. */
export function SiteFooter() {
  return (
    <footer className="site-footer" data-tone="dark">
      <nav className="foot-grid" aria-label="Footer">
        {FOOT.map((col) => (
          <div key={col.title}>
            <p className="foot-head">{col.title}</p>
            <ul>
              {col.links.map((l) =>
                l.href.startsWith("/") ? (
                  <li key={l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ) : (
                  <li key={l.label}>
                    <a href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {l.label}
                    </a>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </nav>
      <div className="foot-small">
        <Link className="foot-mark" href="/" aria-label="Bineural, home">
          <LogoMark />
        </Link>
        <span className="foot-print">
          <span>© Bineural 2026</span>
          <span className="foot-theme">
            <ThemeToggle />
          </span>
        </span>
      </div>
    </footer>
  );
}
