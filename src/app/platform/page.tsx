import type { Metadata } from "next";
import { Closing, HowSection } from "@/components/home/sections";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";
import { CAPABILITIES } from "@/content/company";

export const metadata: Metadata = { title: "Platform · Bineural" };

export default function PlatformPage() {
  return (
    <div className="root">
      <SiteHeader float current="platform" />
      <main>
        <Stage
          plate="platform"
          clip={{ src: "/plates/mri-stage.png", narrow: { src: "/plates/mri-stage-up.png", frames: 50, cols: 320, rows: 500 }, frames: 50, cols: 640, rows: 400, fps: 12, gap: false, label: "A whole human brain seen from above, slice by slice from the crown down, dithered" }}
          title="Universal calibration for brain–computer interfaces."
        >
          <p className="wide-only">
            Three things, one API. The same calls work whether the signal comes from an earbud, an EEG cap or a
            thousand-electrode grid.
          </p>
        </Stage>

        {/* the three things, as banners: a tag and a headline on white, a dithered picture beside them */}
        <section className="banners" aria-label="What the platform does">
          {CAPABILITIES.map((f) => (
            <article key={f.title} className="banner">
              <div className="banner-text">
                <p className="banner-tag">{f.title}</p>
                <h2>{f.line}</h2>
                <p className="banner-sub">{f.text}</p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-dithered picture */}
              <img className="banner-img" src={f.img} alt={f.alt} width={960} height={640} />
            </article>
          ))}
        </section>

        <div className="home-body">
          <HowSection />
        </div>
        <Closing />
      </main>
    </div>
  );
}
