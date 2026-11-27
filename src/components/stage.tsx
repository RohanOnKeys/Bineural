/**
 * A page "sheet": an A-proportioned stage with the title block in the lower
 * left. The network background shows through the rest of it.
 */
export function Stage({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <section className="stage">
      {title && (
        <div className="stage-text">
          <h1>{title}</h1>
          {children && <div className="stage-sub">{children}</div>}
        </div>
      )}
    </section>
  );
}
