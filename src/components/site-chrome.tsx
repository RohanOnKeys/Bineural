import Link from "next/link";
import { FilmDither } from "@/components/film-dither";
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
      <span>Bineural</span>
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

/** On every page: the root layout renders it. Two lists of links, a line of small print, and a small brain turning at its foot, in white dots. */
export function SiteFooter() {
  return (
    <footer className="site-footer" data-tone="dark">
      <div className="foot-grid">
        <ul>
          <li>
            <Link href="/platform">platform</Link>
          </li>
          <li>
            <Link href="/about">about</Link>
          </li>
          <li>
            <Link href="/contact">contact</Link>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`}>request access</a>
          </li>
        </ul>
        <ul>
          <li>
            <a href="https://x.com/BineuralAI" target="_blank" rel="noopener noreferrer">
              x.com
            </a>
          </li>
          <li>
            <a href="https://www.linkedin.com/company/bineural_org" target="_blank" rel="noopener noreferrer">
              linkedin.com
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </li>
        </ul>
      </div>
      <div className="foot-small">
        <span>© Bineural 2026</span>
        <span>privacy policy</span>
        <span>terms of use</span>
        <span className="foot-theme">
          <ThemeToggle />
        </span>
      </div>
      <div className="foot-art-box" aria-hidden>
        {/* a whole brain turning: a clip supplied by the owner, dithered. See CREDITS.md. */}
        <FilmDither src="/plates/footer.mp4" label="" header={false} bare shape={720 / 636} />
      </div>
    </footer>
  );
}
