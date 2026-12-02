// Generates the PERSIANA SVG library: patterns, friezes, rosettes, dividers, architectural frames.
// Outputs: <category>/*.svg (currentColor), themed/{dark,editorial}/<category>/*.svg (baked colours),
//          sprite.svg, manifest.json.   Run: node scripts/generate.mjs
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { f, starPath, rosettePath, circlePath, diamondPath, beadsPath, steppedMerlonPath, archPath, svgDoc } from '../src/geometry.mjs';
import { loadSource, flattenTheme } from '../../../design-tokens/scripts/lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = loadSource();
const themed = Object.fromEntries(['dark', 'editorial'].map((t) => [t, flattenTheme(tokens.color.theme[t], tokens.color.primitive)['ornament.primary'].hex]));

const STROKE = tokens.ornament.stroke; // { hairline:1, fine:1.5, regular:2 }
const BASE_ATTRS = (sw = STROKE.fine) => ` fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true" focusable="false"`;

const elements = [];
/** register an element. kind: 'tile' (seamless repeat), 'strip' (wide), 'single', 'clip' */
const add = (category, name, w, h, body, o = {}) => elements.push({ category, name, w, h, body, kind: o.kind ?? 'single', sw: o.sw ?? STROKE.fine, defs: o.defs ?? '', style: o.style ?? '', attrs: o.attrs ?? null, desc: o.desc ?? '', params: o.params ?? {}, sprite: o.sprite ?? true, repeat: o.repeat ?? null });
const path = (d, extra = '') => `<path d="${d}"${extra}/>`;
const fillPath = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;

/* =========================== PATTERNS (seamless square tiles) =========================== */
{
  const S = 64;
  const R = 22.63; // tips touch diagonally between corner and centre stars (S*sqrt(2)/4 * ... = 45.25/2)
  const centres = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]];
  const big = centres.map(([x, y]) => starPath(x, y, R, 8, 2)).join('');
  const small = centres.map(([x, y]) => starPath(x, y, 9, 8, 2)).join('');
  add('patterns', 'girih-star-8', S, S, path(big + small), { kind: 'tile', desc: 'Eight-pointed khatam star ({8/2}) on a centred lattice; diagonal tips touch. Primary pattern.', params: { vertices: 8, step: 2, tile: S, strokeWidth: STROKE.fine } });
}
{
  const S = 72;
  const centres = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]];
  add('patterns', 'girih-star-12', S, S, path(centres.map(([x, y]) => starPath(x, y, 22, 12, 5)).join('') + centres.map(([x, y]) => circlePath(x, y, 6)).join('')), { kind: 'tile', desc: 'Twelve-pointed star ({12/5}) on a centred lattice with plain gaps. Lower density; for large surfaces.', params: { vertices: 12, step: 5, tile: S, strokeWidth: STROKE.fine } });
}
{
  const S = 48;
  const pts = [[0, 0], [S, 0], [0, S], [S, S], [24, 24]];
  const rosettes = pts.map(([x, y]) => rosettePath(x, y, { petals: 8, r0: 3, R: 13, w: 3.4 })).join('');
  const dots = [[24, 0], [0, 24], [48, 24], [24, 48]].map(([x, y]) => diamondPath(x, y, 2.6)).join('');
  add('patterns', 'rosette-field', S, S, path(rosettes) + fillPath(dots), { kind: 'tile', desc: 'Offset field of eight-petal rosettes with diamond studs. Quiet texture for Editorial backgrounds.', params: { petals: 8, tile: S } });
}
{
  const S = 32;
  const outer = 'M16 0H20V4H24V8H28V12H32V16V20H28V24H24V28H20V32H16H12V28H8V24H4V20H0V16V12H4V8H8V4H12V0Z';
  const inner = 'M16 8H18V10H20V12H22V14H24V16V18H22V20H20V22H18V24H16H14V22H12V20H10V18H8V16V14H10V12H12V10H14V8Z';
  add('patterns', 'stepped-lattice', S, S, path(outer + inner), { kind: 'tile', desc: 'Concentric stepped diamonds (ziggurat / Persepolis stair rhythm). Diamonds touch at tile edges; seamless on both axes.', params: { step: 4, tile: S } });
}
{
  const S = 56;
  const roundel = (x, y) => beadsPath(x, y, 15, 12, 1.9) + circlePath(x, y, 9);
  const body = `<path d="${[[28, 28], [0, 0], [56, 0], [0, 56], [56, 56]].map(([x, y]) => circlePath(x, y, 9)).join('')}"/>` +
    fillPath([[28, 28], [0, 0], [56, 0], [0, 56], [56, 56]].map(([x, y]) => beadsPath(x, y, 15, 12, 1.9)).join('') + [[28, 0], [0, 28], [56, 28], [28, 56]].map(([x, y]) => diamondPath(x, y, 2.4)).join('') + diamondPath(28, 28, 3.2));
  void roundel;
  add('patterns', 'pearl-roundel', S, S, body, { kind: 'tile', desc: 'Sasanian medallion: ring of pearls around a plain disc, offset lattice. For badges, cards and section grounds.', params: { beads: 12, tile: S } });
}

/* =========================== FRIEZES (horizontal repeat tiles + wide strips) =========================== */
const friezes = [];
{
  const W = 32, H = 24;
  const body = fillPath(steppedMerlonPath(4, 20, { steps: 3, sw: 4, sh: 3.5 })) + path('M0 22H32', ` stroke-width="${STROKE.fine}"`);
  friezes.push(['frieze-stepped', W, H, body, 'Stepped crenellation (Persepolis). Primary frieze; use as Section Divider ground.']);
}
{
  const W = 40, H = 32;
  const body = path(rosettePath(20, 16, { petals: 8, r0: 2.5, R: 11, w: 3.2 })) + path('M32.5 16H36.5M3.5 16H7.5') + fillPath(diamondPath(0, 16, 3) + diamondPath(40, 16, 3));
  friezes.push(['frieze-rosette-chain', W, H, body, 'Chain of eight-petal rosettes joined by diamond studs.']);
}
{
  const W = 24, H = 40;
  const body = path('M4 5H20V9H4ZM7 9V33M17 9V33M10.3 10V32M13.7 10V32M4 33H20V37H4Z');
  friezes.push(['frieze-colonnade', W, H, body, 'Abstract fluted columns: vertical rhythm of Apadana colonnades.']);
}
{
  const W = 32, H = 16;
  const body = fillPath(circlePath(4, 8, 1.8) + circlePath(10, 8, 1.8) + circlePath(16, 8, 3.6) + circlePath(22, 8, 1.8) + circlePath(28, 8, 1.8)) + path('M0 1.5H32M0 14.5H32', ` stroke-width="${STROKE.hairline}"`);
  friezes.push(['frieze-pearl', W, H, body, 'Bead-and-reel pearl border. Lightest frieze; for card edges and captions.']);
}
{
  const W = 32, H = 36;
  const body = path(archPath(4, 28, 34, 16, 12) + archPath(8, 24, 34, 17, 8) + 'M0 34H32');
  friezes.push(['frieze-arcade', W, H, body, 'Arcade of ivan arches. Ties friezes to ArchitecturalFrame.']);
}
for (const [name, W, H, body, desc] of friezes) {
  add('friezes', name + '-tile', W, H, body, { kind: 'tile', repeat: 'x', desc: desc + ' Seamless horizontally (repeat-x).', params: { tile: [W, H] } });
  const id = 'pf-' + name;
  add('friezes', name + '-strip', 1200, H, `<rect width="1200" height="${H}" fill="url(#${id})" stroke="none"/>`, { kind: 'strip', defs: `<pattern id="${id}" width="${W}" height="${H}" patternUnits="userSpaceOnUse">${body}</pattern>`, desc: desc + ' Wide strip (1200 wide) built from the tile; scales or crops with preserveAspectRatio.', sprite: false, params: { tile: [W, H] } });
}

/* =========================== ROSETTES =========================== */
add('rosettes', 'rosette-8', 64, 64, path(rosettePath(32, 32, { petals: 8, r0: 5, R: 29, w: 7 })) + fillPath(circlePath(32, 32, 3)), { desc: 'Eight-petal rosette. Default ornament, section marker, loader base.', params: { petals: 8 } });
add('rosettes', 'rosette-12', 64, 64, path(rosettePath(32, 32, { petals: 12, r0: 10, R: 29, w: 4.2 }) + circlePath(32, 32, 8)) + fillPath(circlePath(32, 32, 2.4)), { desc: 'Twelve-petal rosette around a plain ring; ceremonial / hero scale.', params: { petals: 12 } });
add('rosettes', 'rosette-16', 64, 64, path(rosettePath(32, 32, { petals: 16, r0: 11, R: 29, w: 3.6 }) + circlePath(32, 32, 9)) + fillPath(circlePath(32, 32, 2.4)), { desc: 'Sixteen-petal rosette around a ring; the most formal variant.', params: { petals: 16 } });
add('rosettes', 'rosette-mark', 24, 24, path(rosettePath(12, 12, { petals: 6, r0: 1.8, R: 10.5, w: 3.1 }), ` stroke-width="${STROKE.fine}"`) + fillPath(circlePath(12, 12, 1.4)), { desc: 'Six-petal micro rosette (24px): list bullet, badge glyph, Section Numbering ornament.', params: { petals: 6 } });
{
  const style = '.spin{transform-origin:32px 32px;animation:pf-spin 6.4s linear infinite}@keyframes pf-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.spin{animation:none}}';
  add('rosettes', 'rosette-loader', 64, 64, `<g class="spin">${path(rosettePath(32, 32, { petals: 8, r0: 5, R: 29, w: 7 }))}</g>` + fillPath(circlePath(32, 32, 3)), { style, sprite: false, desc: 'Rosette Loader: eight-petal rosette turning once per 6.4s (very slow). Rotation is disabled under prefers-reduced-motion (static rosette remains).', params: { period: '6.4s', reducedMotion: 'static' } });
}

/* =========================== DIVIDERS =========================== */
const gradL = (id, x1, x2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="currentColor"/></linearGradient>`;
const gradR = (id, x1, x2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>`;
{
  const W = 800, H = 24;
  const lines = (a, b) => `<path d="M0 12H${a}" stroke="url(#dl-a)" stroke-width="1"/><path d="M${b} 12H800" stroke="url(#dr-a)" stroke-width="1"/>`;
  const defsFor = (a, b) => gradL('dl-a', 0, a) + gradR('dr-a', b, 800);
  add('dividers', 'divider-stepped', W, H, lines(352, 448) + fillPath(steppedMerlonPath(388, 19, { steps: 3, sw: 4, sh: 3 }) + diamondPath(366, 12, 2.6) + diamondPath(434, 12, 2.6)), { defs: defsFor(352, 448), desc: 'Stepped divider: fading hairlines around a stepped pyramid. Section Divider (default).', params: { width: W } });
  add('dividers', 'divider-rosette', W, H, lines(364, 436) + path(rosettePath(400, 12, { petals: 8, r0: 2, R: 10, w: 2.8 })) + fillPath(circlePath(400, 12, 1.2) + diamondPath(374, 12, 2.4) + diamondPath(426, 12, 2.4)), { defs: defsFor(364, 436), desc: 'Rosette divider: hairlines around a central eight-petal rosette. Major section breaks.', params: { width: W } });
  add('dividers', 'divider-gold-line', W, H, `<path d="M0 12H800" stroke="url(#dg-a)" stroke-width="1"/>` + fillPath(diamondPath(400, 12, 3.6)), { defs: `<linearGradient id="dg-a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="800" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset="0.5" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>`, desc: 'Fine line: one hairline that fades at both ends with a single diamond. Quietest divider.', params: { width: W } });
  add('dividers', 'divider-stepped-center', 80, H, fillPath(steppedMerlonPath(28, 19, { steps: 3, sw: 4, sh: 3 }) + diamondPath(6, 12, 2.6) + diamondPath(74, 12, 2.6)), { desc: 'Centre ornament only (80x24) for CSS-flex dividers with real <hr> lines.', params: { width: 80 } });
  add('dividers', 'divider-rosette-center', 80, H, path(rosettePath(40, 12, { petals: 8, r0: 2, R: 10, w: 2.8 })) + fillPath(circlePath(40, 12, 1.2) + diamondPath(14, 12, 2.4) + diamondPath(66, 12, 2.4)), { desc: 'Centre rosette only (80x24) for CSS-flex dividers.', params: { width: 80 } });
}

/* =========================== ARCHITECTURAL FRAMES =========================== */
const clipDoc = (name, d, desc) => add('frames', `frame-${name}.clip`, 1, 1, '', { kind: 'clip', defs: `<clipPath id="persiana-clip-${name}" clipPathUnits="objectBoundingBox"><path d="${d}"/></clipPath>`, desc, sprite: false, attrs: ' width="0" height="0" aria-hidden="true" focusable="false"', params: { clipPathUnits: 'objectBoundingBox', id: `persiana-clip-${name}` } });
clipDoc('ivan', 'M0 1V.38A.5 .38 0 0 1 1 .38V1Z', 'Clip mask: tall Sasanian ivan (design ratio 3:5). Elliptical arch springing at 38% height.');
clipDoc('arch', 'M0 1V.4A.5 .4 0 0 1 1 .4V1Z', 'Clip mask: simple round arch (design ratio 4:5).');
clipDoc('stepped', 'M.12 0H.88V.06H.94V.12H1V.88H.94V.94H.88V1H.12V.94H.06V.88H0V.12H.06V.06H.12Z', 'Clip mask: square with stepped corners (design ratio 1:1).');
clipDoc('roundel', 'M0 .5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0Z', 'Clip mask: circle for pearl-roundel frames (ratio 1:1).');

const NS = ' vector-effect="non-scaling-stroke"';
const outlineAttrs = (w, h) => ` preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" aria-hidden="true" focusable="false"`;
void outlineAttrs;
const outline = (name, w, h, body, desc) => add('frames', `frame-${name}.outline`, w, h, body, { attrs: ` preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" aria-hidden="true" focusable="false"`, desc, params: { preserveAspectRatio: 'none', nonScalingStroke: true } });
outline('ivan', 300, 500,
  `<path d="M2 498V190A148 188 0 0 1 298 190V498Z"${NS}/><path d="M14 498V190A136 176 0 0 1 286 190V498"${NS} stroke-width="1"/><path d="M2 190H14M286 190H298"${NS}/>`,
  'Outline overlay for the ivan frame: double arch line with imposts. Stretches with the frame (non-scaling stroke).');
outline('arch', 400, 500,
  `<path d="M2 498V200A198 198 0 0 1 398 200V498Z"${NS}/><path d="M14 498V200A186 186 0 0 1 386 200V498"${NS} stroke-width="1"/>`,
  'Outline overlay for the round-arch frame.');
outline('stepped', 400, 400,
  `<path d="M48 2H352V26H376V50H398V350H376V374H352V398H48V374H24V350H2V50H24V26H48Z"${NS}/><path d="M58 12H342V36H366V60H388V340H366V364H342V388H58V364H34V340H12V60H34V36H58Z"${NS} stroke-width="1"/>`,
  'Outline overlay for the stepped-corner square frame.');
outline('roundel', 400, 400,
  `<circle cx="200" cy="200" r="198"${NS}/><circle cx="200" cy="200" r="168"${NS} stroke-width="1"/><path d="${beadsPath(200, 200, 183, 48, 3.4)}" fill="currentColor" stroke="none"/>`,
  'Outline overlay for the pearl roundel: two rings with a ring of 48 pearls.');

/* =========================== WRITE FILES =========================== */
const out = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };
for (const c of ['patterns', 'friezes', 'rosettes', 'dividers', 'frames', 'themed']) rmSync(resolve(ROOT, c), { recursive: true, force: true });

const manifest = [];
const sprite = [];
const render = (e) => svgDoc({ w: e.w, h: e.h, body: e.body, defs: e.defs, style: e.style, extraAttrs: e.attrs ?? BASE_ATTRS(e.sw), title: undefined });
for (const e of elements) {
  let svg = render(e);
  const rel = `${e.category}/${e.name}.svg`;
  out(resolve(ROOT, rel), svg + '\n');
  for (const t of Object.keys(themed)) out(resolve(ROOT, 'themed', t, rel), svg.replaceAll('currentColor', themed[t]) + '\n');
  if (e.sprite) sprite.push(`<symbol id="pf-${e.name}" viewBox="0 0 ${f(e.w)} ${f(e.h)}"${e.attrs ?? BASE_ATTRS(e.sw)}>${e.defs ? `<defs>${e.defs}</defs>` : ''}${e.body}</symbol>`);
  manifest.push({ id: e.name, file: rel, category: e.category, kind: e.kind, viewBox: [e.w, e.h], repeat: e.repeat, bytes: Buffer.byteLength(svg) + 1, themed: Object.keys(themed).map((t) => `themed/${t}/${rel}`), animated: !!e.style, description: e.desc, params: e.params });
}
out(resolve(ROOT, 'sprite.svg'), `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${sprite.join('')}</svg>\n`);
writeFileSync(resolve(ROOT, 'manifest.json'), JSON.stringify({ name: 'persiana-svg-library', version: '1.0.0', phase: '2.4', themeColours: themed, strokeWidths: STROKE, elements: manifest }, null, 2));
console.log(`generated ${elements.length} elements (x3 variants) + sprite.svg + manifest.json`);
