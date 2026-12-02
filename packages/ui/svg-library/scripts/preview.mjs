// Builds preview.html: every element rendered in BOTH themes (mask technique + baked <img> variant).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const m = JSON.parse(readFileSync(resolve(ROOT, 'manifest.json'), 'utf8'));
const uri = (file) => "url('data:image/svg+xml;base64," + readFileSync(resolve(ROOT, file)).toString('base64') + "')";
const by = (c) => m.elements.filter((e) => e.category === c);
const kb = (e) => (e.bytes / 1024).toFixed(1) + ' KB';

const maskBox = (e, w, h, extra = '') => `<div class="ink" style="width:${w}px;height:${h}px;-webkit-mask:${uri(e.file)} center/${e.kind === 'tile' && !e.repeat ? e.viewBox[0] * 1.0 + 'px' : 'contain'} ${e.kind === 'tile' ? 'repeat' : 'no-repeat'};mask:${uri(e.file)} center/${e.kind === 'tile' && !e.repeat ? e.viewBox[0] + 'px' : 'contain'} ${e.kind === 'tile' ? 'repeat' : 'no-repeat'};${extra}"></div>`;
const cell = (e, themeName, inner) => `<div class="theme" data-theme="${themeName}"><div class="stage">${inner}</div></div>`;
const card = (e, w, h, extra = '') => `<figure class="card"><figcaption><b>${e.id}</b><span>${kb(e)} · ${e.kind}</span></figcaption><div class="pair">${cell(e, 'dark', maskBox(e, w, h, extra))}${cell(e, 'editorial', maskBox(e, w, h, extra))}</div></figure>`;

const sections = [];
sections.push(['Patterns (tiles, shown at 1x on 240x160)', by('patterns').map((e) => card(e, 240, 160, 'opacity:.55'))]);
sections.push(['Friezes (repeat-x tiles)', by('friezes').filter((e) => e.kind === 'tile').map((e) => card(e, 300, e.viewBox[1] * 1.5, `-webkit-mask-size:auto ${e.viewBox[1] * 1.5}px;mask-size:auto ${e.viewBox[1] * 1.5}px;-webkit-mask-repeat:repeat-x;mask-repeat:repeat-x;opacity:.9`))]);
sections.push(['Rosettes', by('rosettes').map((e) => card(e, e.id === 'rosette-mark' ? 48 : 120, e.id === 'rosette-mark' ? 48 : 120))]);
sections.push(['Dividers (800x24 shown at 1x, centre-cropped; and centre-only)', by('dividers').map((e) => card(e, 240, 40, e.viewBox[0] > 200 ? '-webkit-mask-size:800px auto;mask-size:800px auto' : '-webkit-mask-size:auto 24px;mask-size:auto 24px'))]);

const frameIds = [['ivan', 150, 250, 'ArchitecturalFrame: ivan'], ['arch', 200, 250, 'ArchitecturalFrame: arch'], ['stepped', 200, 200, 'ArchitecturalFrame: stepped'], ['roundel', 200, 200, 'ArchitecturalFrame: roundel']];
const svgClips = ['ivan', 'arch', 'stepped', 'roundel'].map((n) => readFileSync(resolve(ROOT, `frames/frame-${n}.clip.svg`), 'utf8')).join('');
const frameCard = ([n, w, h, label]) => {
  const one = (t) => `<div class="theme" data-theme="${t}"><div class="stage"><div class="frame" style="width:${w}px;height:${h}px"><div class="photo" style="clip-path:url(#persiana-clip-${n})"></div><div class="ink" style="position:absolute;inset:0;-webkit-mask:${uri(`frames/frame-${n}.outline.svg`)} center/100% 100% no-repeat;mask:${uri(`frames/frame-${n}.outline.svg`)} center/100% 100% no-repeat"></div></div></div></div>`;
  return `<figure class="card"><figcaption><b>${label}</b><span>clip + outline</span></figcaption><div class="pair">${one('dark')}${one('editorial')}</div></figure>`;
};
sections.push(['Architectural frames (clip-path mask + outline overlay)', frameIds.map(frameCard)]);

const html = `<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA SVG library preview</title>
<link rel="stylesheet" href="../../fonts/fonts.css">
<link rel="stylesheet" href="../../design-tokens/dist/tokens.css">
<style>
body{margin:0;font:14px/1.5 var(--font-en-body);background:#0b0b0b;color:#ddd;padding:24px}
h1{font:600 22px var(--font-en-display);margin:0 0 4px}h2{font:600 15px var(--font-en-body);margin:32px 0 12px;letter-spacing:.04em;text-transform:uppercase;color:#aaa}
p.note{margin:0 0 8px;color:#999;max-width:70ch}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:16px}
.card{margin:0;border:1px solid #2a2a2a;border-radius:8px;overflow:hidden;background:#141414}
figcaption{display:flex;justify-content:space-between;padding:8px 12px;font-size:12px;color:#aaa}figcaption b{color:#fff;font-weight:600}
.pair{display:grid;grid-template-columns:1fr 1fr}
.theme{background:var(--color-bg-canvas);color:var(--color-text-primary);padding:16px;display:flex;justify-content:center;align-items:center;min-height:80px}
.stage{display:flex;justify-content:center;align-items:center;max-width:100%}
.ink{background:var(--color-ornament-primary)}
.frame{position:relative}.photo{position:absolute;inset:0;background:linear-gradient(160deg,var(--color-bg-surface3),var(--color-bg-surface1) 60%,var(--color-ornament-subtle))}
.legend{display:flex;gap:16px;font-size:12px;color:#888;margin-bottom:8px}
</style></head><body>
<div style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${svgClips.replaceAll('width="0" height="0"', 'width="0" height="0"')}</div>
<h1>PERSIANA SVG library — preview</h1>
<p class="note">Each element is rendered in <b>Dark Luxury</b> (left, data-theme="dark") and <b>Editorial</b> (right, data-theme="editorial") using the CSS-mask technique with the token <code>--color-ornament-primary</code>. Source files use <code>currentColor</code>; baked colour copies live in <code>themed/</code>.</p>
${sections.map(([t, cards]) => `<h2>${t}</h2><div class="grid">${cards.join('')}</div>`).join('\n')}
</body></html>`;
writeFileSync(resolve(ROOT, 'preview.html'), html);
console.log('preview.html written');
