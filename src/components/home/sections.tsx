import Link from "next/link";
import { Listings, Parts } from "@/components/home/choose";
import { Drift } from "@/components/home/drift";
import { HeatDisc } from "@/components/home/heat-disc";
import { MovingGraph } from "@/components/home/moving-graph";
import { DELIVERABLES } from "@/content/company";

/* Every section is laid out in two halves, straight on the page. Nothing sits in a box. */

export function PeopleSection() {
  return (
    <section className="sec duo duo--mid">
      <div className="say">
        <h2>
          No two brains answer <br />
          the same way.
        </h2>
        <p>
          Play one sentence to a room of people and every head gives you a different map. That is why decoders have
          always been rebuilt person by person, over hours of recording.
        </p>
        <p>With Bineural a new person listens for a few minutes, and the decoder is theirs.</p>
      </div>
      <HeatDisc />
    </section>
  );
}

export function TimeSection() {
  return (
    <>
      <section className="sec duo duo--mid">
        <MovingGraph />
        <div className="say">
          <h2>
            Where the <br />
            time goes.
          </h2>
          <p>
            Every time someone new puts a device on, the work starts again. A decoder built from scratch spends hours
            catching up.
          </p>
          <p>Ours fits within minutes, and stays there.</p>
        </div>
      </section>
      <section className="sec duo duo--mid">
        <div className="say">
          <h2>
            Back in line, <br />
            fast.
          </h2>
          <p>
            Signals drift. A headset sits differently, a day goes by, and yesterday&rsquo;s decoder no longer quite fits.
          </p>
          <p>A short recalibration pulls it back to the person.</p>
        </div>
        <Drift />
      </section>
    </>
  );
}

export function HowSection() {
  return (
    <section className="sec">
      <Parts />
    </section>
  );
}

export function CodeSection() {
  return (
    <section className="sec duo">
      <div className="say">
        <h2>
          A few lines <br />
          of Python.
        </h2>
        {DELIVERABLES.map((d) => (
          <p key={d.title}>
            <strong>{d.title}.</strong> {d.text}
          </p>
        ))}
      </div>
      <Listings />
    </section>
  );
}

export function Closing() {
  return (
    <section className="closing">
      <h2>
        Bring your device. <br />
        We&rsquo;ll bring the decoder.
      </h2>
      <p>Tell us what you record and what you want to decode, and we will set you up.</p>
      <div className="closing-acts">
        <Link className="act" href="/contact">
          Request access
        </Link>
        <Link className="act act--quiet" href="/platform">
          See the platform
        </Link>
      </div>
    </section>
  );
}
