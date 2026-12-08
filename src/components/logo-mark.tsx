/**
 * The Bineural mark: two waves crossing on one baseline, a single line that
 * passes under itself. Drawn in currentColor, with no background, so it is
 * white on dark surfaces and black on light ones.
 */
export const MARK_PATH =
  "M284.5 172V153.2C282.5 153 281.5 152.6 279.8 151.5C264.5 141.6 234 50.6 224 29.5" +
  "C221.9 25.2 217.7 18.2 214.7 14.5C207.9 6.3 198.2.7 187.5.3C159.7-.9 142.9 32.3 132.6 53.5L130 59" +
  "C121.5 44.1 113 32.3 95.5 32C64.6 31.5 52.4 67.4 41 90.5C35 102.6 29.2 114.5 23 126.5" +
  "C19.7 132.9 13.8 145.6 8.5 150.1C5.3 152.6 3 153 0 153.2V172H79C84 172 88.5 170.8 92.5 168.8" +
  "C99.1 165.6 104.8 159.5 108.7 153.5C112.8 147.3 115.1 141 118 134.5C123.6 122.3 128.9 109.9 133.8 97.5" +
  "C141.5 77.9 158.1 32.6 175.5 21.1C179.8 18.2 183.5 17.6 188.5 18.4C194.7 19.5 200.4 25.4 203.7 30.5" +
  "C208.3 37.5 224.1 79.8 228.2 90.5C235.5 109.8 244.1 128.8 252.7 147.5L255 152.8H205" +
  "C202 152.8 199.8 152.6 197.5 152C192.6 150.7 188.1 147.1 184.7 143.5C175.7 133.9 155.5 95.7 149 82.5L146.6 78" +
  "L137.4 102.5C147.7 121.4 165.3 163.3 185.5 170.6C189 171.8 193 172 197 172Z" +
  "M31.2 152.8C40.8 134.4 69.6 65.9 80.5 55.5C86 50.3 92.1 47.8 99.5 50.9C109.4 55.1 116.3 71.6 121 80.5" +
  "C114.8 94.8 98 140.3 87.5 148.8C84.5 151.5 81 152.8 76 152.8Z";

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 284.5 172"
      fill="currentColor"
      fillRule="evenodd"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={MARK_PATH} />
    </svg>
  );
}
