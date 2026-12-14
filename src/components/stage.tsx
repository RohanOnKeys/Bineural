/**
 * The opening of an inner page: a dark frame with a picture behind it (one of
 * /public/plates) and the title in the lower left. Without a plate it is light:
 * the page itself, no picture.
 */
/* each picture's own ground, so the frame matches it at the edges and before it loads */
const GROUND: Record<string, string> = { platform: "#f4f7f2", about: "#f4f7f2", lost: "#f4f7f2" };

export function Stage({ title, plate, children }: { title: string; plate?: string; children?: React.ReactNode }) {
  return (
    <section
      className={plate ? "stage" : "stage stage--light"}
      data-tone="light"
      data-solid={plate ? undefined : true}
      style={plate ? ({ "--plate": `url("/plates/${plate}.webp")`, "--ground": GROUND[plate] } as React.CSSProperties) : undefined}
    >
      <div className="stage-text">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}
