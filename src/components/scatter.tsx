/* eslint-disable @next/next/no-img-element -- fixed, already sized photographs */
import { Doodle, type DoodleKind } from "@/components/doodle";

export type Shot = { src: string; alt: string; x: number; y: number; w: number; r: number; depth?: number; doodle?: DoodleKind; ratio?: number };

/**
 * Photographs scattered over a section like a collage, each at its own slight angle and depth, drifting
 * at its own pace as you scroll (--view, from sheets.tsx), with a pencil mark beside some of them.
 * Positions are shares of the section's width and height.
 */
export function Scatter({ shots, className = "" }: { shots: Shot[]; className?: string }) {
  return (
    <div className={`scatter ${className}`}>
      {shots.map((s, i) => (
        <figure
          key={s.src}
          className="scatter-shot"
          style={{ "--x": `${s.x}%`, "--y": `${s.y}%`, "--w": `${s.w}%`, "--r": `${s.r}deg`, "--d": s.depth ?? 1, zIndex: i + 1 } as React.CSSProperties}
        >
          <img src={s.src} alt={s.alt} loading="lazy" style={s.ratio ? ({ aspectRatio: s.ratio } as React.CSSProperties) : undefined} />
          {s.doodle && <Doodle kind={s.doodle} className="scatter-doodle" />}
        </figure>
      ))}
    </div>
  );
}
