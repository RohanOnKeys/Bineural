import { HeroWords } from "@/components/hero-words";
import { LogoStrip } from "@/components/logo-strip";
import { SignalField } from "@/components/signal-field";
import { SiteHeader } from "@/components/site-chrome";

const HEADLINE = "Bineural is building an implant that connects the brain directly to a computer.";

export default function Home() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <SignalField
          hero={
            <>
              <HeroWords text={HEADLINE} keys={["implant", "brain", "computer."]} />
              <p>
                A brain–computer interface records the activity of neurons, decodes what a person intends, and sends
                information back. We are building one for people with paralysis, so they can type, move a cursor and
                communicate again.
              </p>
            </>
          }
        />
        <LogoStrip label="Researchers from" />
      </main>
    </div>
  );
}
