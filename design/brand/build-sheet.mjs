// Builds brand-sheet.html (logo versions on both grounds, clear space, minimum sizes, colour pairs with contrast, misuse).
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSource, hexToRgb, contrast } from '../../packages/design-tokens/scripts/lib.mjs';
const ROOT = dirname(fileURLToPath(import.meta.url));
const P = loadSource().color.primitive;
const cr = (a, b) => contrast(hexToRgb(a), hexToRgb(b)).toFixed(2) + ':1';
const pairs = [
  ['Symbol Antique Gold on Persian Black', P.antiqueGold, P.persianBlack], ['Wordmark Warm White on Persian Black', P.warmWhite, P.persianBlack],
  ['Symbol Gold Ink on Ivory', P.goldInk, P.ivory], ['Wordmark Dark Ink on Ivory', P.darkInk, P.ivory],
  ['Symbol Gold Ink on Sand', P.goldInk, P.sand], ['Symbol Gold Ink on Paper', P.goldInk, P.paper],
  ['NOT ALLOWED: Antique Gold on Ivory', P.antiqueGold, P.ivory], ['NOT ALLOWED: Persian Gold on Ivory (small mark)', P.persianGold, P.ivory],
];
const L = (n, v) => `logo/persiana-${n}-${v}.svg`;
const on = (bg, v, w, n = 'lockup-horizontal') => `<div class="g" style="background:${bg}"><img src="${L(n, v)}" width="${w}" alt=""></div>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA brand sheet v1.0</title><style>
body{margin:0;font:15px/1.55 system-ui,sans-serif;background:#eee;color:#222;padding:32px;max-width:1180px;margin-inline:auto}h1{margin:0 0 4px}h2{margin:36px 0 12px;border-bottom:1px solid #bbb;padding-bottom:6px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}.g{display:flex;align-items:center;justify-content:center;padding:28px;min-height:130px;border-radius:4px;border:1px solid #0002}
table{border-collapse:collapse;width:100%;background:#fff}td,th{padding:6px 10px;border:1px solid #ddd;text-align:start;font-size:14px}.bad td:first-child{color:#a3302a}
.cs{position:relative;display:inline-block;background:#101010;padding:0}.cs .zone{position:absolute;inset:0;border:1px dashed #C5A15B}.cs .inner{margin:15px;outline:1px solid #3DB4BA;display:inline-block;line-height:0}
.mis{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.mis figure{margin:0;background:#fff;border:1px solid #ddd;border-radius:4px;overflow:hidden}.mis .stage{height:110px;display:flex;align-items:center;justify-content:center;background:#101010}.mis figcaption{padding:8px 10px;font-size:13px}.mis figcaption:before{content:"✕ ";color:#a3302a;font-weight:700}
.small{display:flex;gap:24px;align-items:flex-end;padding:20px;background:#101010;border-radius:4px}
</style></head><body><h1>PERSIANA brand sheet <small>v1.0</small></h1><p>Geometric symbol (Sasanian ivan + eight-pointed khatam star) and a constructed Latin wordmark. The Persian lockup uses live text as an interim until the display font licence is confirmed.</p>
<h2>1. Versions</h2><div class="grid">
${on('#101010', 'on-dark', 300)}${on('#F6F2E9', 'on-light', 300)}${on('#101010', 'on-dark', 190, 'lockup-stacked')}${on('#F6F2E9', 'on-light', 190, 'lockup-stacked')}
${on('#101010', 'on-dark', 280, 'lockup-fa')}${on('#F6F2E9', 'on-light', 280, 'lockup-fa')}${on('#101010', 'on-dark', 100, 'symbol')}${on('#F6F2E9', 'on-light', 100, 'symbol')}
${on('#DED2BD', 'on-light', 300)}${on('#FCFAF5', 'on-light', 300)}<div class="g" style="background:#444;color:#fff"><img src="${L('lockup-horizontal', 'mono')}" width="300" alt="" style="filter:invert(1)"></div><div class="g" style="background:#fff"><img src="${L('lockup-horizontal', 'mono')}" width="300" alt=""></div></div>
<h2>2. Clear space and minimum size</h2><p>Clear space = <b>X</b>, where X is the width of the star in the symbol (about 27% of the symbol width; 17 units when the symbol is 64 units high). Keep X free on all sides; the dashed line marks the exclusion zone (drawn at X for the 280 px example).</p>
<div class="cs"><div class="zone"></div><div class="inner"><img src="${L('lockup-horizontal', 'on-dark')}" width="280" alt=""></div></div>
<table style="margin-top:12px"><tr><th>Asset</th><th>Minimum width</th><th>Notes</th></tr><tr><td>Horizontal lockup</td><td>140 px / 36 mm</td><td>Below this use the symbol alone.</td></tr><tr><td>Stacked lockup</td><td>96 px / 25 mm</td><td></td></tr><tr><td>Persian lockup</td><td>150 px / 40 mm</td><td>Persian glyphs need more room than Latin.</td></tr><tr><td>Symbol</td><td>24 px / 6 mm</td><td>Under 24 px use the favicon construction (thicker strokes).</td></tr><tr><td>Favicon construction</td><td>16 px</td><td>Verified at 16 and 32 px.</td></tr></table>
<div class="small"><img src="${L('symbol', 'on-dark')}" width="96" alt=""><img src="${L('symbol', 'on-dark')}" width="48" alt=""><img src="${L('symbol', 'on-dark')}" width="24" alt=""><img src="favicon/favicon-32.png" width="32" alt=""><img src="favicon/favicon-16.png" width="16" alt=""><img src="favicon/favicon-48.png" width="48" alt=""></div>
<h2>3. Colour pairs and contrast (computed)</h2><table><tr><th>Pair</th><th>Ratio</th><th>Target</th></tr>${pairs.map(([n, a, b]) => `<tr class="${n.startsWith('NOT') ? 'bad' : ''}"><td>${n}</td><td>${cr(a, b)}</td><td>${n.startsWith('NOT') ? 'Below 3:1 for a graphic mark: do not use' : 'Graphic >= 3:1; text >= 4.5:1'}</td></tr>`).join('')}</table>
<p>Rule: on dark grounds the symbol is Antique Gold; on light grounds the symbol is Gold Ink (never Antique Gold or Persian Gold). Mono version uses a single colour (Warm White, Dark Ink, black or white).</p>
<h2>4. Incorrect use</h2><div class="mis">
<figure><div class="stage"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" style="transform:scaleX(1.5)" alt=""></div><figcaption>Do not stretch or skew</figcaption></figure>
<figure><div class="stage"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" style="filter:hue-rotate(160deg) saturate(3)" alt=""></div><figcaption>Do not recolour outside the palette</figcaption></figure>
<figure><div class="stage"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" style="filter:drop-shadow(0 0 10px #C5A15B) drop-shadow(3px 3px 0 #f00)" alt=""></div><figcaption>No shadows, glows or outlines</figcaption></figure>
<figure><div class="stage" style="background:#F6F2E9"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" alt=""></div><figcaption>Do not use the on-dark logo on light grounds (gold on ivory is about 2.2:1)</figcaption></figure>
<figure><div class="stage" style="background:repeating-linear-gradient(45deg,#7a5f2e,#7a5f2e 10px,#C5A15B 10px,#C5A15B 20px)"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" alt=""></div><figcaption>No busy or low-contrast backgrounds</figcaption></figure>
<figure><div class="stage"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" style="transform:rotate(-12deg)" alt=""></div><figcaption>Do not rotate</figcaption></figure>
<figure><div class="stage"><div style="display:flex;flex-direction:column;align-items:center;gap:6px"><img src="${L('wordmark', 'on-dark')}" width="150" alt=""><img src="${L('symbol', 'on-dark')}" width="40" alt=""></div></div><figcaption>Do not rearrange lockups (symbol goes above or before the wordmark only)</figcaption></figure>
<figure><div class="stage"><img src="${L('lockup-horizontal', 'on-dark')}" width="220" style="opacity:.35" alt=""></div><figcaption>No transparency tricks that reduce contrast</figcaption></figure></div>
<h2>5. Files</h2><p>See <code>logo/</code> (symbol, wordmark, lockup-horizontal, lockup-stacked, lockup-fa in on-dark / on-light / mono), <code>favicon/</code> (favicon.svg adaptive, PNG 16/32/48, favicon.ico, apple-touch-icon 180, icon 192/512, maskable 512, Safari pinned tab).</p></body></html>`;
writeFileSync(resolve(ROOT, 'brand-sheet.html'), html);
console.log('brand-sheet.html built');
