import Link from "next/link";
import { PARTS } from "@/content/company";

/* Laid out in two halves, straight on the page. Nothing sits in a box. */

/** How it works, in four plain points beside a line that sums them up. */
export function HowSection() {
  return (
    <section className="sec duo">
      <div className="say">
        <h2>
          Where the nerve ends, <br />
          the machine begins.
        </h2>
        <p>A new person is connected in minutes, because most of the work is done before they sit down.</p>
      </div>
      <dl className="how">
        {PARTS.map((p) => (
          <div key={p.title}>
            <dt>{p.title}</dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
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
