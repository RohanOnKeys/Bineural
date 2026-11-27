import { NeuralBg } from "@/components/neural-bg";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";

export const metadata: Metadata = { title: "About · Bineural" };

export default function AboutPage() {
  return (
    <div className="root">
      <NeuralBg seed={3} warm={0.82} />
      <SiteHeader current="about" />
      <main>
        <Stage
          title="Bineural builds brain–computer interfaces."
        >
          <p>
            We are making an implant that lets people with paralysis control a computer directly with neural activity,
            and in time other devices too.
          </p>
        </Stage>

        <section className="run-sec">
          <div className="run">
            <p>
              The name is the junction we work at, between carbon and silicon: living neurons on one side, electronics
              on the other.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
