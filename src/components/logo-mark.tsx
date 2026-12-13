/**
 * The Bineural mark: two hemispheres as stepped brackets with round ends, and a
 * branching star between them. Drawn with strokes in currentColor and no
 * background, so it is white on dark surfaces and dark on light ones, and it
 * follows the header's colour as that fades.
 */
const LEFT =
  "M435 306L434 318L427 330L395 342L386 354L384 366L384 390L377 402L349 414L338 426L335 438L335 558L338 570L347 582L376 594L383 606L384 630L387 642L397 654L427 666L432 678L433 686";
const RIGHT =
  "M584 306L585 318L592 330L624 342L633 354L635 366L635 390L642 402L670 414L681 426L684 438L684 558L681 570L672 582L643 594L636 606L635 630L632 642L622 654L592 666L587 678L586 686";
// the star: in each quarter, a level arm and an upright arm meet and run in to the middle
const ARMS =
  "M405 447L442 447L470 458M462 392L462 430L470 458M405 553L442 553L470 542M462 608L462 570L470 542" +
  "M615 447L578 447L550 458M558 392L558 430L550 458M615 553L578 553L550 542M558 608L558 570L550 542";
const SPOKES = "M470 458L510 500L550 458M470 542L510 500L550 542";
const ENDS: [number, number][] = [
  [435, 306],
  [433, 686],
  [584, 306],
  [586, 686],
];

export const MARK_VIEWBOX = "302 272 416 448";

export function MarkShapes() {
  return (
    <>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d={LEFT} strokeWidth={46} />
        <path d={RIGHT} strokeWidth={46} />
        <path d={ARMS} strokeWidth={30} />
        <path d={SPOKES} strokeWidth={40} />
      </g>
      <g fill="currentColor">
        {ENDS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={26} />
        ))}
      </g>
    </>
  );
}

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox={MARK_VIEWBOX}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <MarkShapes />
    </svg>
  );
}
