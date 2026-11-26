import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";

const NAV = [
  { href: "/research", label: "Research" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

type Section = "research" | "about" | "contact";

function Nav({ current }: { current?: Section }) {
  return (
    <nav className="nav caps" aria-label="Site">
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} aria-current={current && n.href === `/${current}` ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader({ current }: { current?: Section }) {
  return (
    <header className="bar">
      <Link className="brand" href="/" aria-label="Bineural, home">
        <LogoMark className="brand-mark" />
        <span>Bineural</span>
      </Link>
      <Nav current={current} />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <span className="caps">Bineural, 2026</span>
      <Nav />
    </footer>
  );
}
