import Link from "next/link";
import { Listings } from "@/components/home/choose";
import { DELIVERABLES } from "@/content/company";

/* Laid out in two halves, straight on the page. Nothing sits in a box. */

export function CodeSection() {
  return (
    <section id="code" className="sec duo">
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
