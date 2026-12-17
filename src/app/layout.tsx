import type { Metadata, Viewport } from "next";
import { Caveat, Didact_Gothic, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { LoadAhead } from "@/components/load-ahead";
import { Preloader } from "@/components/preloader";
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
    <html lang="en" className={`${serif.variable} ${mono.variable} ${italic.variable} ${hand.variable}`} suppressHydrationWarning>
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
        <SelectionDigits />
        <LoadAhead />
      </body>
    </html>
  );
}
