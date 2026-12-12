/**
 * The opening of an inner page: a dark frame with a drawing set in characters behind it
 * (one of /public/plates) and the title in the lower left.
 */
export function Stage({ title, plate, children }: { title: string; plate: string; children?: React.ReactNode }) {
  return (
    <section
      className="stage"
      data-tone="dark"
      style={{ "--plate": `url("/plates/${plate}.webp")` } as React.CSSProperties}
    >
      <div className="stage-text">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}
