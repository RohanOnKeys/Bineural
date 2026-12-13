import type { Metadata, Viewport } from "next";
import { Brygada_1918, IBM_Plex_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-chrome";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import "./globals.css";

// Brygada 1918: a revival of a Polish antique serif of 1918, from the same tradition as
// the paid serif on tacitlabs.co, used for all the text as there. IBM Plex Mono for code.
const serif = Brygada_1918({
  variable: "--font-brygada",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Bineural",
  description: "Universal fast calibration for brain–computer interfaces: any device, any user, a working decoder in minutes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#171917" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${mono.variable}`} suppressHydrationWarning>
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
