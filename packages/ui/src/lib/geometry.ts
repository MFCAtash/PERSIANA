// Typed port of packages/ui/svg-library/src/geometry.mjs — pure functions returning SVG path data (no DOM).
// The .mjs file stays the source for the build-time SVG library; tests assert both agree on key values.
export type Pt = readonly [number, number];
export const f = (x: number): string => {
  const r = Math.round(x * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};
const rad = (d: number): number => (d * Math.PI) / 180;
export const polar = (cx: number, cy: number, r: number, deg: number): Pt => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const P = (pt: Pt): string => `${f(pt[0])} ${f(pt[1])}`;

/** Inner/outer radius ratio of the star polygon {n/k}. {8/2} (khatam) -> 0.7654 */
export const starRatio = (n: number, k: number): number => Math.cos((k * Math.PI) / n) / Math.cos(((k - 1) * Math.PI) / n);

/** Closed star outline with n outer tips (first tip at angle `rot`). */
export function starPath(cx: number, cy: number, R: number, n = 8, k = 2, rot = 0): string {
  const r = R * starRatio(n, k);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    pts.push(polar(cx, cy, R, rot + (360 / n) * i));
    pts.push(polar(cx, cy, r, rot + (360 / n) * (i + 0.5)));
  }
  return 'M' + pts.map(P).join('L') + 'Z';
}

export function petalPath(cx: number, cy: number, r0: number, R: number, w: number, deg: number): string {
  const base = polar(cx, cy, r0, deg);
  const tip = polar(cx, cy, R, deg);
  const mid = polar(cx, cy, (r0 + R) / 2, deg);
  const c1 = polar(mid[0], mid[1], w, deg + 90);
  const c2 = polar(mid[0], mid[1], w, deg - 90);
  return `M${P(base)}Q${P(c1)} ${P(tip)}Q${P(c2)} ${P(base)}Z`;
}

export interface RosetteOptions { petals?: number; r0?: number; R?: number; w?: number; rot?: number }
export function rosettePath(cx: number, cy: number, { petals = 8, r0 = 4, R = 28, w = 7, rot = -90 }: RosetteOptions = {}): string {
  let d = '';
  for (let i = 0; i < petals; i++) d += petalPath(cx, cy, r0, R, w, rot + (360 / petals) * i);
  return d;
}

export const circlePath = (cx: number, cy: number, r: number): string =>
  `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
export const diamondPath = (cx: number, cy: number, r: number): string =>
  `M${f(cx)} ${f(cy - r)}L${f(cx + r)} ${f(cy)}L${f(cx)} ${f(cy + r)}L${f(cx - r)} ${f(cy)}Z`;

/** Stepped pyramid (Persepolis crenellation). Width = 2*steps*sw. */
export function steppedMerlonPath(x0: number, yBase: number, { steps = 3, sw = 4, sh = 4 }: { steps?: number; sw?: number; sh?: number } = {}): string {
  const pts: Pt[] = [[x0, yBase]];
  let x = x0;
  let y = yBase;
  for (let i = 0; i < steps; i++) { y -= sh; pts.push([x, y]); x += sw; pts.push([x, y]); }
  for (let i = 0; i < steps; i++) { pts.push([x, y]); x += sw; pts.push([x, y]); y += sh; pts.push([x, y]); }
  pts.push([x, yBase]);
  return 'M' + pts.map(P).join('L') + 'Z';
}
