import Link from "next/link";
import { HeaderWatch } from "@/components/header-watch";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { CONTACT_EMAIL } from "@/content/company";

const NAV = [
  { href: "/platform", label: "Platform" },
  { href: "/about", label: "About" },
] as const;

type Section = "platform" | "about" | "contact";

export function SiteHeader({ current }: { current?: Section }) {
  return (
    <header className="site-header">
      <HeaderWatch />
      <div className="bar">
        <Link className="brand" href="/" aria-label="Bineural, home">
          <LogoMark className="brand-mark" />
          <span>Bineural</span>
        </Link>
        <div className="bar-end">
          <nav className="nav" aria-label="Site">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={current && n.href === `/${current}` ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
            <Link href="/contact" aria-current={current === "contact" ? "page" : undefined}>
              Contact
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-in">
        <div className="footer-cols">
          <div>
            <p className="footer-head">Company</p>
            <ul>
              <li>
                <Link href="/platform">Platform</Link>
              </li>
              <li>
                <Link href="/about">About</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="footer-head">Contact</p>
            <ul>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`}>Email us</a>
              </li>
            </ul>
          </div>
          <a className="btn btn--ghost footer-cta" href={`mailto:${CONTACT_EMAIL}`}>
            Request access <span aria-hidden>↗</span>
          </a>
        </div>
        <LogoMark className="footer-mark" title="Bineural" />
      </div>
    </footer>
  );
}
