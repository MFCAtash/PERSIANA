// Pure geometry helpers: return SVG path data / markup strings. No DOM, no deps.
// These functions are the parametric core that the Phase-4 <PersianPattern> component will reuse.
export const f = (x) => { const r = Math.round(x * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
const rad = (d) => (d * Math.PI) / 180;
export const polar = (cx, cy, r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const P = (pt) => `${f(pt[0])} ${f(pt[1])}`;

/** Inner/outer radius ratio of the star polygon {n/k}. {8/2} (khatam) -> 0.7654 */
export const starRatio = (n, k) => Math.cos((k * Math.PI) / n) / Math.cos(((k - 1) * Math.PI) / n);

/** Closed star outline, n outer tips (first tip at angle `rot`, default on +x axis). */
export function starPath(cx, cy, R, n = 8, k = 2, rot = 0) {
  const r = R * starRatio(n, k);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push(polar(cx, cy, R, rot + (360 / n) * i));
    pts.push(polar(cx, cy, r, rot + (360 / n) * (i + 0.5)));
  }
  return 'M' + pts.map(P).join('L') + 'Z';
}

/** One lens-shaped petal from radius r0 to R at angle `deg`, half-width w. */
export function petalPath(cx, cy, r0, R, w, deg) {
  const base = polar(cx, cy, r0, deg);
  const tip = polar(cx, cy, R, deg);
  const midR = (r0 + R) / 2;
  const mid = polar(cx, cy, midR, deg);
  const c1 = polar(mid[0], mid[1], w, deg + 90);
  const c2 = polar(mid[0], mid[1], w, deg - 90);
  return `M${P(base)}Q${P(c1)} ${P(tip)}Q${P(c2)} ${P(base)}Z`;
}

/** Rosette: `petals` lens petals. */
export function rosettePath(cx, cy, { petals = 8, r0 = 4, R = 28, w = 7, rot = -90 } = {}) {
  let d = '';
  for (let i = 0; i < petals; i++) d += petalPath(cx, cy, r0, R, w, rot + (360 / petals) * i);
  return d;
}

export const circlePath = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
export const diamondPath = (cx, cy, r) => `M${f(cx)} ${f(cy - r)}L${f(cx + r)} ${f(cy)}L${f(cx)} ${f(cy + r)}L${f(cx - r)} ${f(cy)}Z`;

/** Beads on a circle (as small circles), for pearl roundels. */
export function beadsPath(cx, cy, ringR, count, beadR, rot = -90) {
  let d = '';
  for (let i = 0; i < count; i++) { const [x, y] = polar(cx, cy, ringR, rot + (360 / count) * i); d += circlePath(x, y, beadR); }
  return d;
}

/** Stepped pyramid (Persepolis crenellation): `steps` steps up and down. Width = 2*steps*sw. */
export function steppedMerlonPath(x0, yBase, { steps = 3, sw = 4, sh = 4 } = {}) {
  const pts = [[x0, yBase]];
  let x = x0, y = yBase;
  for (let i = 0; i < steps; i++) { y -= sh; pts.push([x, y]); x += sw; pts.push([x, y]); }
  for (let i = 0; i < steps; i++) { pts.push([x, y]); x += sw; pts.push([x, y]); y += sh; pts.push([x, y]); }
  pts.push([x, yBase]);
  return 'M' + pts.map(P).join('L') + 'Z';
}

/** Arch outline (elliptical): from (x0,yBase) up to ySpring, arc over to x1, down to yBase. */
export const archPath = (x0, x1, yBase, ySpring, ry) => `M${f(x0)} ${f(yBase)}V${f(ySpring)}A${f((x1 - x0) / 2)} ${f(ry)} 0 0 1 ${f(x1)} ${f(ySpring)}V${f(yBase)}`;

/** Wrap content as a standalone svg document string. */
export function svgDoc({ w, h, body, title, extraAttrs = '', defs = '', style = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}"${extraAttrs}>${title ? `<title>${title}</title>` : ''}${style ? `<style>${style}</style>` : ''}${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
}
