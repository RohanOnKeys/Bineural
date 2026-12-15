import { FrameDither } from "@/components/frame-dither";

/**
 * The opening of an inner page: a sage frame with a picture behind it, white on the sage, (one of
 * /public/plates) or something live, and the title in the lower left. With neither it is light:
 * the page itself, no picture. With a clip, a dithered clip plays over the picture (frame-dither.tsx).
 */
/* the pictures' ground, the sage, so the frame matches them at the edges and before they load */
const GROUND = "#6f8f79";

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
  /** something live drawn over the picture (Contact's head, the 404's folds) */
  layer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const sage = plate || layer;
  return (
    <section
      className={sage ? "stage" : "stage stage--light"}
      data-tone={sage ? "dark" : "light"}
      data-solid={sage ? undefined : true}
      style={sage ? ({ "--plate": plate ? `url("/plates/${plate}.webp")` : "none", "--ground": GROUND } as React.CSSProperties) : undefined}
    >
      {clip && <FrameDither className="stage-clip" ground={GROUND} {...clip} />}
      {layer}
      <div className="stage-text">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}
