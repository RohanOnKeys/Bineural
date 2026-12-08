/**
 * A page "sheet": an A-proportioned stage with the title block in the lower
 * left. The page's drawn background shows through the rest of it; `plain` is for
 * pages without one, and closes the space up.
 */
export function Stage({ title, plain, children }: { title?: string; plain?: boolean; children?: React.ReactNode }) {
  return (
    <section className={plain ? "stage stage--plain" : "stage"}>
      {title && (
        <div className="stage-text">
          <h1>{title}</h1>
          {children && <div className="stage-sub">{children}</div>}
        </div>
      )}
    </section>
  );
}
