import { DitherPlate } from "@/components/dither-plate";

/**
 * A page "sheet": an A-proportioned stage with a dithered plate filling the
 * art area and, optionally, a title block in the lower left.
 */
export function Stage({
  plate,
  title,
  children,
}: {
  plate: { src: string; alt: string; cell?: number };
  title?: string;
  children?: React.ReactNode;
}) {
  const hasText = Boolean(title);
  return (
    <section className={`stage ${hasText ? "stage--text" : "stage--full"}`}>
      <div className="stage-art">
        <DitherPlate
          src={plate.src}
          cell={plate.cell ?? 3}
          duration={2.6}
          delay={0.25}
          radius={150}
          label={plate.alt}
        />
      </div>
      {hasText && (
        <div className="stage-text">
          <h1>{title}</h1>
          {children && <div className="stage-sub">{children}</div>}
        </div>
      )}
    </section>
  );
}
