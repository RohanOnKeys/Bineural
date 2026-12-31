/**
 * Words set huge and tight across the whole width (after follow.art's layout, which the owner sent),
 * in Big Shoulders (weight 800). Each word's width is known from the font's own advances, so CSS can size it
 * to fill its container exactly (`font-size: 100cqi / width`).
 */
const ADVANCE: Record<string, number> = { A: 985, B: 975, C: 999, D: 1005, E: 856, F: 842, G: 1008, H: 1015, I: 482, J: 933, K: 1006, L: 795, M: 1618, N: 1193, O: 1018, P: 973, Q: 1018, R: 979, S: 979, T: 841, U: 1014, V: 1005, W: 1657, X: 928, Y: 897, Z: 830, " ": 436, ".": 488, ",": 522, "-": 896 };

export function giantWidth(text: string) {
  return [...text.toUpperCase()].reduce((w, ch) => w + (ADVANCE[ch] ?? 900), 0) / 2000;
}

export function Giant({ text = "", className = "", lines }: { text?: string; className?: string; lines?: string[] }) {
  const rows = lines ?? [text];
  const em = Math.max(...rows.map(giantWidth));
  return (
    <span className={`giant ${className}`} style={{ "--em": em.toFixed(3) } as React.CSSProperties} aria-hidden>
      {rows.map((r) => (
        <span key={r} className="giant-row">
          {r}
        </span>
      ))}
    </span>
  );
}
