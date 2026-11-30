import Link from "next/link";
import { HeaderWatch } from "@/components/header-watch";
import { LogoMark } from "@/components/logo-mark";
import { MobileMenu } from "@/components/mobile-menu";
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
        </Link>
        <div className="bar-end">
          <nav className="nav" aria-label="Site">
            <ThemeToggle />
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={current && n.href === `/${current}` ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
            <Link href="/contact" className="nav-pill" aria-current={current === "contact" ? "page" : undefined}>
              Contact
            </Link>
          </nav>
        </div>
        <MobileMenu items={[...NAV]} current={current ? `/${current}` : undefined} />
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
              <li>Careers</li>
              <li>Updates</li>
            </ul>
          </div>
          <div>
            <p className="footer-head">Contact</p>
            <ul>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`}>Email us</a>
              </li>
              <li>X</li>
              <li>LinkedIn</li>
              <li>Instagram</li>
              <li>YouTube</li>
            </ul>
          </div>
          <div>
            <p className="footer-head">Legal</p>
            <ul>
              <li>Privacy Policy</li>
              <li>Terms of Use</li>
            </ul>
          </div>
        </div>
        <a className="footer-cta" href={`mailto:${CONTACT_EMAIL}`}>
          Request access <span aria-hidden>↗</span>
        </a>
        <div className="footer-bottom">
          <Link href="/" aria-label="Bineural, home" className="footer-logo">
            <LogoMark className="footer-mark" />
          </Link>
          <p className="footer-copy">© Bineural 2026</p>
        </div>
      </div>
    </footer>
  );
}
