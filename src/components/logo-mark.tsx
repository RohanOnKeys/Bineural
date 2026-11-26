/**
 * The Bineural mark: a head that resolves out of a pixel grid.
 * Units are grid squares; one path, so abutting cells render without seams.
 */
export const MARK_PATH =
  "M7 0H7.5A3.2 3.2 0 0 1 10.7 3.2V4.4L11.2 6.2Q11.25 6.6 10.85 6.6H10.15Q9.95 6.6 9.95 6.8V8.55Q9.95 9 9.5 9H7V8H8V7H7Z" +
  "M8.8 4V5H9.8V4Z" + // eye (counter-wound, cuts a hole)
  "M2 0h1v1h-1ZM4 0h2v1h-2ZM6 1h1v1h-1ZM0 2h1v1h-1ZM3 2h3v1h-3ZM2 3h1v1h-1ZM5 3h1v1h-1Z" +
  "M1 4h1v1h-1ZM3 4h4v1h-4ZM4 5h1v1h-1ZM6 5h1v1h-1ZM2 6h1v1h-1ZM4 6h2v1h-2ZM3 7h1v1h-1Z" +
  "M6 7h1v1h-1ZM1 8h1v1h-1ZM4 8h2v1h-2Z";

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 11.25 9"
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={MARK_PATH} />
    </svg>
  );
}
