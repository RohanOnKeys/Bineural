/**
 * The inks a live picture draws with, read from its panel: the panel's own colour (its ground), a middle
 * ink and the brightest. A panel names its inks with --art and --art-hi (globals.css); without them the
 * picture runs from the ground through a paler tint of it to white, as before.
 */
export type Rgb = [number, number, number];

export function parseColor(v: string): Rgb | null {
  const s = v.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    const n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const rgb = s.match(/rgba?\(([^)]+)\)/);
  if (rgb) {
    const p = rgb[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(Number);
    if (p.length === 3 && p.every((x) => Number.isFinite(x))) return [p[0] / 255, p[1] / 255, p[2] / 255];
  }
  return null;
}

const toward = (c: Rgb, k: number): Rgb => [c[0] * (1 - k) + k, c[1] * (1 - k) + k, c[2] * (1 - k) + k];

export function inks(el: Element, fallback: Rgb = [0.2, 0.2, 0.26]) {
  const cs = getComputedStyle(el);
  const ground = parseColor(cs.backgroundColor) ?? fallback;
  const art = parseColor(cs.getPropertyValue("--art"));
  const hi = parseColor(cs.getPropertyValue("--art-hi"));
  return { ground, mid: art ?? toward(ground, 0.52), hi: hi ?? ([1, 1, 1] as Rgb), inked: !!art };
}
