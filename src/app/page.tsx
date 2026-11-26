import { LogoStrip } from "@/components/logo-strip";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";

export default function Home() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <h1 className="sr-only">Bineural, brain–computer interfaces</h1>
        <Stage plate={{ src: "/plates/cerebrum.png", alt: "A human brain, side view, drawn in coloured dots." }} />
        <LogoStrip label="Researchers from" />
      </main>
      <SiteFooter />
    </div>
  );
}
