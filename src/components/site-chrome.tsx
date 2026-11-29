import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV = [
  { href: "/platform", label: "Platform" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

type Section = "platform" | "about" | "contact";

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
      <div className="bar-end">
        <Nav current={current} />
        <ThemeToggle />
      </div>
    </header>
  );
}
