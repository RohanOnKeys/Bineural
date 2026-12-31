import Link from "next/link";
import { FlowDots } from "@/components/flow-dots";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";

export default function NotFound() {
  return (
    <div className="root">
      <SiteHeader float />
      <main>
        <Stage tone="green" word="LOST" plate="lost" layer={<FlowDots name="folds" />} title="There is no page here.">
          <p className="mail">
            <Link href="/">Back to the start</Link>
          </p>
        </Stage>
      </main>
    </div>
  );
}
