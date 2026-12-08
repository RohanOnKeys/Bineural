import type { Metadata, Viewport } from "next";
import { Archivo, EB_Garamond, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-chrome";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import "./globals.css";

const serif = EB_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const sans = Archivo({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bineural",
  description: "Universal fast calibration for brain–computer interfaces: any device, any user, a working decoder in minutes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#040d08" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
