import { HeroWords } from "@/components/hero-words";
import { Closing, CodeSection, HowSection, PeopleSection, TimeSection } from "@/components/home/sections";
import { SignalWords } from "@/components/home/signal-words";
import { LogoStrip } from "@/components/logo-strip";
import { SiteHeader } from "@/components/site-chrome";

const HEADLINE = "Inference from brain,\nin minutes";
const KEYS = ["inference", "brain", "minutes"];

export default function Home() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <section className="open">
          <HeroWords text={HEADLINE} keys={KEYS} />
          <SignalWords />
        </section>
        <div className="home-body">
          <section className="lede">
            <p>
              Bineural builds brain decoders that fit each new person.{" "}
              <span>
                A few minutes of guided listening replaces hours of calibration, on earbuds, EEG caps, MEG or ECoG.
              </span>
            </p>
          </section>
          <PeopleSection />
          <TimeSection />
          <HowSection />
          <CodeSection />
        </div>
        <Closing />
        <LogoStrip label="Researchers from" />
      </main>
    </div>
  );
}
