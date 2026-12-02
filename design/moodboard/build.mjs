// Builds moodboard.html + moodboard.md from references.json. Thumbnails are abstract studies drawn from the SVG library.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const LIB = resolve(ROOT, '../../packages/ui/svg-library');
const d = JSON.parse(readFileSync(resolve(ROOT, 'references.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(resolve(LIB, 'manifest.json'), 'utf8'));
const find = (id) => manifest.elements.find((e) => e.id === id);
const uri = (file) => `url('data:image/svg+xml;base64,${readFileSync(resolve(LIB, file)).toString('base64')}')`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const r of d.references) if (!find(r.use)) throw new Error('Unknown library element: ' + r.use);

const thumb = (r, i) => {
  const e = find(r.use);
  const isTile = e.kind === 'tile';
  const outline = r.use.endsWith('.outline');
  const size = isTile ? (e.repeat ? 'auto 36px' : e.viewBox[0] * 0.9 + 'px') : outline ? '100% 100%' : 'contain';
  const rep = isTile ? (e.repeat ? 'repeat-x' : 'repeat') : 'no-repeat';
  return `<div class="thumb" data-theme="${i % 2 ? 'editorial' : 'dark'}"><div class="ink" style="-webkit-mask:${uri(e.file)} center/${size} ${rep};mask:${uri(e.file)} center/${size} ${rep}"></div></div>`;
};
const cards = d.references.map((r, i) => `<article class="ref"><div class="num">${String(r.n).padStart(2, '0')}</div>${thumb(r, i)}<div class="body"><h3>${esc(r.name)}</h3><p class="meta">${esc(r.period)}</p><p><b>Extract:</b> ${esc(r.extract)}</p><p><b>Abstraction rule:</b> ${esc(r.rule)}</p><p class="meta">Library study: <code>${r.use}</code></p>${r.note ? `<p class="meta">${esc(r.note)}</p>` : ''}<p class="slot">Reference photo: to be captured with licence record (Phase 0 audit). TODO(you)</p></div></article>`).join('');
const kw = d.keywords.map((k) => `<div class="kw"><h2>${k.en} <span lang="fa" dir="rtl">${k.fa}</span></h2><p>${esc(k.means)}</p><p><b>Translates to:</b> ${esc(k.translates)}</p><p><b>Avoid:</b> ${esc(k.avoid)}</p></div>`).join('');
writeFileSync(resolve(ROOT, 'moodboard.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA mood board v1.0</title>
<link rel="stylesheet" href="../../packages/fonts/fonts.css"><link rel="stylesheet" href="../../packages/design-tokens/dist/tokens.css"><style>
body{margin:0;background:#0d0d0d;color:#e8e2d4;font:15px/1.6 var(--font-en-body);padding:32px;max-width:1280px;margin-inline:auto}
h1{font:600 34px var(--font-en-display);margin:0}.sub{color:#9b968c;margin:4px 0 24px}
.kws{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:40px}.kw{border:1px solid #2a2a2a;padding:20px;border-radius:4px;background:#141414}.kw h2{margin:0 0 8px;font:600 22px var(--font-en-display);color:#C5A15B}.kw h2 span{font-family:var(--font-fa-display);color:#E4D2A6;margin-inline-start:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}.ref{position:relative;border:1px solid #2a2a2a;border-radius:4px;overflow:hidden;background:#141414}
.num{position:absolute;top:8px;left:12px;font:600 12px var(--font-en-body);letter-spacing:.14em;color:#C5A15B;z-index:1}
.thumb{height:130px;background:var(--color-bg-canvas);display:flex}.thumb .ink{flex:1;background:var(--color-ornament-primary);margin:20px}
.body{padding:14px 16px 16px}.body h3{margin:0 0 2px;font:600 17px var(--font-en-display)}.body p{margin:6px 0;font-size:13.5px}.meta{color:#9b968c}.slot{border:1px dashed #3a3a3a;padding:6px 8px;color:#8a8478;font-size:12.5px!important}
code{font-size:12px;color:#E4D2A6}
</style></head><body><h1>PERSIANA mood board <small style="font-size:14px;color:#9b968c">v1.0 · ${d.references.length} references</small></h1>
<p class="sub">Identity keywords (locked v1.0, pending owner sign-off) and abstraction studies. Thumbnails are code-drawn studies from the SVG library, alternating Dark Luxury / Editorial. Photographs are intentionally not included: licences must be cleared first.</p>
<section class="kws">${kw}</section><section class="grid">${cards}</section></body></html>`);

const md = [`# Mood board v1.0 and identity keywords`, ``, `Status: keywords **locked v1.0 pending owner sign-off** (roadmap Phase 2.1). ${d.references.length} references; photographs are collected separately with a licence record (no image is embedded or linked here).`, ``, `## Three identity keywords`, ``, ...d.keywords.flatMap((k) => [`### ${k.en} (${k.fa})`, `- Means: ${k.means}`, `- Translates to: ${k.translates}`, `- Avoid: ${k.avoid}`, ``]), `## References and abstraction rules`, ``, `| # | Reference | Period | What we extract | Abstraction rule | Library study |`, `|---|---|---|---|---|---|`, ...d.references.map((r) => `| ${r.n} | ${r.name}${r.note ? ' *(' + r.note + ')*' : ''} | ${r.period} | ${r.extract} | ${r.rule} | \`${r.use}\` |`), ``, `## Photo collection checklist (TODO(you))`, ``, `- [ ] For each reference: one licensed or self-shot photo; record source, author, licence, URL in \`content/media-manifest/\`.`, `- [ ] Prefer own photography or openly licensed archives; verify the licence page, do not assume.`, `- [ ] Never ship a reference photo as UI decoration: references inform, the SVG library ornaments.`, ``];
writeFileSync(resolve(ROOT, 'moodboard.md'), md.join('\n'));
console.log('moodboard built');
