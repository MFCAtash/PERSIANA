// Builds PERSIANA logo SVGs (symbol, wordmark, lockups, favicon) from geometry. Run: node scripts/build-brand.mjs
// The wordmark is constructed from stroked paths (no font dependency). The Persian lockup uses <text> in Amiri Bold
// with an embedded 9 KB subset (ADR-0008, decided in Phase 0).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { f, starPath, circlePath } from '../../../packages/ui/svg-library/src/geometry.mjs';
import { loadSource, flattenTheme } from '../../../packages/design-tokens/scripts/lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = (rel, s) => { const p = resolve(ROOT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s + '\n'); };

const tk = loadSource();
const P = tk.color.primitive;
const COL = {
  dark:  { symbol: P.antiqueGold, word: P.warmWhite, bg: P.persianBlack },
  light: { symbol: P.goldInk,     word: P.darkInk,   bg: P.ivory },
};

/* ---------- Symbol: Ivan-and-Star (128 x 128) ---------- */
const SYM_W = 128;
const symbolBody = (symColor) => {
  const star = starPath(64, 86, 17, 8, 2) + circlePath(64, 86, 4.5);
  return [
    `<path d="M20 122V62A44 54 0 0 1 108 62V122" fill="none" stroke="${symColor}" stroke-width="4" stroke-linejoin="miter"/>`,
    `<path d="M33 122V62A31 40 0 0 1 95 62V122" fill="none" stroke="${symColor}" stroke-width="2.5" stroke-linejoin="miter"/>`,
    `<path d="M12 62H33M95 62H116" fill="none" stroke="${symColor}" stroke-width="2.5"/>`,
    `<path d="M8 122H120" fill="none" stroke="${symColor}" stroke-width="4"/>`,
    `<path d="${star}" fill="${symColor}" fill-rule="evenodd"/>`,
  ].join('');
};

/* ---------- Wordmark PERSIANA: constructed letters, cap height 40 ---------- */
const LETTERS = {
  P: (x) => [`M${x + 2} 40V2H${x + 15}A10 10 0 0 1 ${x + 15} 22H${x + 2}`, 28],
  E: (x) => [`M${x + 24} 2H${x + 2}V40H${x + 24}M${x + 2} 21H${x + 20}`, 28],
  R: (x) => [`M${x + 2} 40V2H${x + 15}A10 10 0 0 1 ${x + 15} 22H${x + 2}M${x + 14} 22L${x + 26} 40`, 30],
  S: (x) => [`M${x + 24} 9C${x + 21} 4 ${x + 17} 2 ${x + 13} 2C${x + 7} 2 ${x + 3} 5.5 ${x + 3} 11C${x + 3} 16.5 ${x + 7} 18.5 ${x + 13} 20.5C${x + 19} 22.5 ${x + 24} 24.5 ${x + 24} 30C${x + 24} 36 ${x + 19} 40 ${x + 13} 40C${x + 8} 40 ${x + 4} 38 ${x + 2} 33`, 28],
  I: (x) => [`M${x + 2} 2V40`, 6],
  A: (x) => [`M${x + 1} 40L${x + 17} 2L${x + 33} 40M${x + 7.5} 28H${x + 26.5}`, 35],
  N: (x) => [`M${x + 2} 40V2L${x + 28} 40V2`, 30],
};
const GAP = 11;
const wordmarkPath = () => {
  let x = 0, d = '';
  for (const ch of 'PERSIANA') { const [seg, adv] = LETTERS[ch](x); d += seg; x += adv + GAP; }
  return { d, width: x - GAP };
};
const WM = wordmarkPath();
const WM_STROKE = 3.4;
const wordmarkEl = (color, tx, ty, scale) =>
  `<path transform="translate(${f(tx)} ${f(ty)}) scale(${scale})" d="${WM.d}" fill="none" stroke="${color}" stroke-width="${WM_STROKE}" stroke-linejoin="miter" stroke-miterlimit="2" stroke-linecap="butt"/>`;

const svg = (w, h, inner, title, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="${title}"${extra}><title>${title}</title>${inner}</svg>`;

// Persian lockup text: Amiri Bold (ADR-0008). A 9 KB subset of Amiri Bold (only the glyphs of «میراث پارسی»)
// is embedded as a data-URI @font-face so the SVG renders identically everywhere, also inside <img>.
// Regenerate the subset with: python3 design/brand/scripts/make-lockup-font.py
import { readFileSync, existsSync } from 'node:fs';
const FA_B64 = (() => { const p = new URL('./fa-lockup-font.woff.b64', import.meta.url); return existsSync(p) ? readFileSync(p, 'utf8').trim() : ''; })();
const FA_FONT = "PersianaLockupFa, Amiri, 'Noto Naskh Arabic', Tahoma, serif";
const faDefs = FA_B64 ? `<defs><style>@font-face{font-family:PersianaLockupFa;font-weight:700;src:url(data:font/woff;base64,${FA_B64}) format('woff')}</style></defs>` : '';
const faText = (color, x, y, size, anchor = 'start') => `${faDefs}<text x="${f(x)}" y="${f(y)}" font-family="${FA_FONT}" font-size="${size}" font-weight="700" fill="${color}" direction="rtl" text-anchor="${anchor}" xml:lang="fa">میراث پارسی</text>`;

const variants = {
  'on-dark': COL.dark,
  'on-light': COL.light,
  mono: { symbol: 'currentColor', word: 'currentColor' },
};

for (const [vn, c] of Object.entries(variants)) {
  // Symbol
  out(`logo/persiana-symbol-${vn}.svg`, svg(SYM_W, SYM_W, symbolBody(c.symbol), 'PERSIANA symbol'));

  // Wordmark (Latin)
  const wmScale = 0.7; // cap height 28
  const wmW = WM.width * wmScale + WM_STROKE, wmH = 40 * wmScale + WM_STROKE;
  out(`logo/persiana-wordmark-${vn}.svg`, svg(wmW, wmH, wordmarkEl(c.word, WM_STROKE / 2, WM_STROKE / 2 + 0, wmScale), 'PERSIANA'));

  // Horizontal lockup: symbol 64 high + wordmark cap 30
  {
    const symH = 64, symS = symH / SYM_W, ws = 0.75, gap = 22;
    const wH = 40 * ws, wTop = (symH - wH) / 2;
    const width = symH + gap + WM.width * ws + WM_STROKE;
    out(`logo/persiana-lockup-horizontal-${vn}.svg`, svg(width, symH, `<g transform="scale(${symS})">${symbolBody(c.symbol)}</g>` + wordmarkEl(c.word, symH + gap, wTop, ws), 'PERSIANA'));
  }

  // Stacked lockup: symbol 88 over wordmark cap 28, centered
  {
    const symH = 88, symS = symH / SYM_W, ws = 0.7, gap = 20;
    const wW = WM.width * ws + WM_STROKE, wH = 40 * ws + WM_STROKE;
    const width = Math.max(symH, wW) + 8, height = symH + gap + wH;
    out(`logo/persiana-lockup-stacked-${vn}.svg`, svg(width, height, `<g transform="translate(${f((width - symH) / 2)} 0) scale(${symS})">${symbolBody(c.symbol)}</g>` + wordmarkEl(c.word, (width - wW) / 2 + WM_STROKE / 2, symH + gap + WM_STROKE / 2, ws), 'PERSIANA'));
  }

  // Persian lockup: symbol + میراث پارسی (Amiri Bold, embedded subset)
  {
    const symH = 64, symS = symH / SYM_W, gap = 22, textW = 150;
    out(`logo/persiana-lockup-fa-${vn}.svg`, svg(symH + gap + textW, symH, `<g transform="scale(${symS})">${symbolBody(c.symbol)}</g>` + faText(c.word, symH + gap + textW, 44, 34), 'میراث پارسی'));
  }
}

/* ---------- Favicon (adaptive) + pinned tab ---------- */
const favBody = (col) => `<path d="M10 58V30A22 26 0 0 1 54 30V58" fill="none" stroke="${col}" stroke-width="6" stroke-linejoin="miter"/><path d="M5 58H59" fill="none" stroke="${col}" stroke-width="6"/><path d="${starPath(32, 41, 10.5, 8, 2)}" fill="${col}"/>`;
out('favicon/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><title>PERSIANA</title><style>.m{stroke:${COL.light.symbol};fill:none}.s{fill:${COL.light.symbol}}@media (prefers-color-scheme:dark){.m{stroke:${COL.dark.symbol}}.s{fill:${COL.dark.symbol}}}</style><path class="m" d="M10 58V30A22 26 0 0 1 54 30V58" stroke-width="6" stroke-linejoin="miter"/><path class="m" d="M5 58H59" stroke-width="6"/><path class="s" d="${starPath(32, 41, 10.5, 8, 2)}"/></svg>`);
out('favicon/safari-pinned-tab.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${favBody('#000')}</svg>`);
// Raster source tiles (opaque dark tile + gold glyph): rasterized by scripts/rasterize.py
const tile = (size, radiusPct, glyphPct) => {
  const g = size * glyphPct, o = (size - g) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${f(size * radiusPct)}" fill="${COL.dark.bg}"/><g transform="translate(${f(o)} ${f(o)}) scale(${f(g / 64)})">${favBody(COL.dark.symbol)}</g></svg>`;
};
out('favicon/_src/tile-rounded.svg', tile(512, 0.2, 0.62));
out('favicon/_src/tile-full.svg', tile(512, 0, 0.62));
out('favicon/_src/tile-maskable.svg', tile(512, 0, 0.46));

console.log('brand SVGs written. Wordmark width (units):', f(WM.width));
