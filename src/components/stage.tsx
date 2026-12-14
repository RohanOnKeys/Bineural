import { FrameDither } from "@/components/frame-dither";

/**
 * The opening of an inner page: a dark frame with a picture behind it (one of
 * /public/plates) and the title in the lower left. Without a plate it is light:
 * the page itself, no picture. With a clip, a dithered clip plays over the picture (frame-dither.tsx).
 */
/* each picture's own ground, so the frame matches it at the edges and before it loads */
const GROUND: Record<string, string> = { platform: "#f4f7f2", about: "#f4f7f2", lost: "#f4f7f2" };

type Clip = { src: string; narrow?: { src: string; frames: number; cols: number; rows: number }; frames: number; cols: number; rows: number; fps?: number; gap?: boolean; label: string };

export function Stage({
  title,
  plate,
  clip,
  layer,
  children,
}: {
  title: string;
  plate?: string;
  clip?: Clip;
  /** something live drawn over the picture (About's flowing dots) */
  layer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={plate ? "stage" : "stage stage--light"}
      data-tone="light"
      data-solid={plate ? undefined : true}
      style={plate ? ({ "--plate": `url("/plates/${plate}.webp")`, "--ground": GROUND[plate] } as React.CSSProperties) : undefined}
    >
      {clip && <FrameDither className="stage-clip" ground={GROUND[plate ?? "platform"] ?? "#f4f7f2"} {...clip} />}
      {layer}
      <div className="stage-text">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}
