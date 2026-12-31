import Link from "next/link";
import { Doodle } from "@/components/doodle";
import { Giant } from "@/components/giant";
import { TurningCards } from "@/components/turning-cards";
import { PARTS } from "@/content/company";

/* Laid out in two halves, straight on the page. Nothing sits in a box. */

/** How it works, in four plain points beside a line that sums them up. */
export function HowSection() {
  return (
    <TurningCards
      steps={PARTS}
      heading={
        <>
          Where the nerve ends, <br />
          the machine begins.
        </>
      }
      line="A new person is connected in minutes, because most of the work is done before they sit down."
    />
  );
}

export function Closing() {
  return (
    <section className="fa fa--brand closing" data-tone="dark">
      <Giant text="Start" className="fa-giant" />
      <Doodle kind="swoosh" className="closing-swoosh" />
      <div className="fa-cols">
        <div>
          <p className="fa-label">Bring your device</p>
          <p className="fa-big">We&rsquo;ll bring the decoder.</p>
        </div>
        <div>
          <p className="fa-text">Tell us what you record and what you want to decode, and we will set you up.</p>
          <p className="closing-acts">
            <Link className="act" href="/contact">
              Request access
            </Link>
            <Link className="act act--quiet" href="/platform">
              See the platform
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
