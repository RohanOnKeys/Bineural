import Link from "next/link";
import { SiteHeader } from "@/components/site-chrome";
import { Stage } from "@/components/stage";

export default function NotFound() {
  return (
    <div className="root">
      <SiteHeader />
      <main>
        <Stage title="There is no page here.">
          <p className="mail">
            <Link href="/">Back to the start</Link>
          </p>
        </Stage>
      </main>
    </div>
  );
}
