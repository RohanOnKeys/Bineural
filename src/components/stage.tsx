import { FrameDither } from "@/components/frame-dither";
import { Giant } from "@/components/giant";

/**
 * The opening of an inner page: a coloured frame with a picture behind it, white on the colour, (one of
 * /public/plates) or something live, and the title in the lower left. With neither it is light:
 * the page itself, no picture. With a clip, a dithered clip plays over the picture (frame-dither.tsx).
 */
/* each page heading has its own colour from the palette; its pictures are dithered on it */
const GROUND = { green: "var(--brand)", brand: "var(--brand)", rose: "#c95f7f", slate: "#4c74a3", orange: "#d0623a" } as const;

type Clip = { src: string; narrow?: { src: string; frames: number; cols: number; rows: number }; frames: number; cols: number; rows: number; fps?: number; gap?: boolean; label: string };

export function Stage({
  title,
  plate,
  clip,
  layer,
  tone = "green",
  word,
  children,
}: {
  title: string;
  plate?: string;
  clip?: Clip;
  /** something live drawn over the picture (About's film, the 404's folds) */
  layer?: React.ReactNode;
  /** the heading's colour */
  tone?: keyof typeof GROUND;
  /** the page's word, set huge across the top */
  word?: string;
  children?: React.ReactNode;
}) {
  const sage = plate || layer;
  return (
    <section
      className={sage ? "stage" : "stage stage--light"}
      data-tone={sage ? "dark" : "light"}
      data-solid={sage ? undefined : true}
      style={sage ? ({ "--plate": plate ? `url("/plates/${plate}.webp")` : "none", "--ground": GROUND[tone] } as React.CSSProperties) : undefined}
    >
      {clip && <FrameDither className="stage-clip" ground={GROUND[tone]} {...clip} />}
      {layer}
      {word && <Giant text={word} className="stage-giant" />}
      <div className="stage-text">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}
