import { FrameDither } from "@/components/frame-dither";

/**
 * The opening of an inner page: a sage frame with a picture behind it, white on the sage, (one of
 * /public/plates) and the title in the lower left. Without a plate it is light:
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
  /** something live drawn over the picture (the 404's folds) */
  layer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={plate ? "stage" : "stage stage--light"}
      data-tone={plate ? "dark" : "light"}
      data-solid={plate ? undefined : true}
      style={plate ? ({ "--plate": `url("/plates/${plate}.webp")`, "--ground": GROUND } as React.CSSProperties) : undefined}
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
