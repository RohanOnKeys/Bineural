import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Caveat, Didact_Gothic, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import Link from "next/link";
import { LoadAhead } from "@/components/load-ahead";
import { Preloader } from "@/components/preloader";
import { Sheets } from "@/components/sheets";
import { SelectionDigits } from "@/components/selection-digits";
import { SiteFooter } from "@/components/site-chrome";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import "./globals.css";

// Didact Gothic for all the text (the owner's pick), IBM Plex Mono for code.
const serif = Didact_Gothic({
  variable: "--font-didact",
  subsets: ["latin"],
  weight: "400",
});

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Only for the thoughts drifting behind the landing's statements (far-field.tsx), fetched when needed.
// the giant words across each section (giant.tsx): tall and narrow, set in capitals
const display = Big_Shoulders({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "800",
});

const italic = Instrument_Serif({
  variable: "--font-thought",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  preload: false,
});

const hand = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: "500",
  preload: false,
});

export const metadata: Metadata = {
  title: "Bineural",
  description: "Universal fast calibration for brain–computer interfaces: any device, any user, a working decoder in minutes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171917" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${mono.variable} ${display.variable} ${italic.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Preloader />
        <noscript>
          <style>{".preload{display:none}"}</style>
        </noscript>
        {children}
        <SiteFooter />
        {/* always in the corner, as on follow.art: the way in */}
        <Link className="cta-fixed" href="/contact">
          Request access
        </Link>
        <Sheets />
        <SelectionDigits />
        <LoadAhead />
      </body>
    </html>
  );
}
