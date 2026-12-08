/**
 * The site's one colour, #03fc6f, and its shades (same hue, less light).
 * On dark the scale climbs to the full green; on the pale ground it runs from
 * the full green down into deep shades, so that thin lines still show.
 */
type Stop = [number, [number, number, number]];

const ON_DARK: Stop[] = [
  [0, [1, 112, 49]],
  [0.5, [2, 188, 83]],
  [1, [3, 252, 111]],
];
const ON_LIGHT: Stop[] = [
  [0, [3, 226, 99]],
  [0.5, [2, 160, 70]],
  [1, [1, 84, 37]],
];

/** "r,g,b" at t (0..1) along the scale for the current theme. */
export function green(t: number, dark: boolean) {
  const stops = dark ? ON_DARK : ON_LIGHT;
  const u = Math.min(1, Math.max(0, t));
  const i = u < stops[1][0] ? 1 : 2;
  const [s0, c0] = stops[i - 1];
  const [s1, c1] = stops[i];
  const f = (u - s0) / (s1 - s0);
  return c0.map((v, k) => Math.round(v + (c1[k] - v) * f)).join(",");
}
