// Phase 2.5 (extension) — page-level components used by the 2.8 comps, every state, both themes, RTL + LTR.
// Run: node design/components/build-extended.mjs -> components-extended.html
import { writeFileSync } from 'node:fs';
import { COMPONENT_CSS, PAGE_CSS } from '../pages/lib.mjs';
const panel = (theme, lang) => { const fa = lang === 'fa', T = (a, b) => (fa ? a : b);
  const row = (h, inner) => `<div class="r"><h4>${h}</h4><div class="w">${inner}</div></div>`;
  const cell = (s, inner) => `<div class="c"><small>${s}</small>${inner}</div>`;
  return `<section class="panel" data-theme="${theme}" dir="${fa ? 'rtl' : 'ltr'}" lang="${lang}"><h3>${theme === 'dark' ? 'Dark Luxury' : 'Editorial'} · ${lang}</h3>
${row('Input', ['default', 'focus', 'error', 'disabled'].map((s) => cell(s, `<div class="field" style="width:230px"><label>${T('ایمیل', 'Email')}</label><input class="input" ${s === 'focus' ? 'style="box-shadow:0 0 0 var(--focus-ring-offset) var(--color-focus-offset),0 0 0 calc(var(--focus-ring-offset) + var(--focus-ring-width)) var(--color-focus-ring)"' : ''} ${s === 'error' ? 'aria-invalid="true" dir="ltr" value="name@"' : ''} ${s === 'disabled' ? 'disabled' : ''}>${s === 'error' ? `<span class="err">${T('نشانی کامل نیست.', 'Address incomplete.')}</span>` : ''}</div>`)).join(''))}
${row('Breadcrumb', `<nav class="crumbs"><a href="#">${T('خانه', 'Home')}</a><span>/</span><a href="#">${T('آثار', 'Works')}</a><span>/</span><span>${T('تخت جمشید', 'Persepolis')}</span></nav>`)}
${row('Facts box', `<div class="facts" style="width:260px"><dl><dt>${T('استان', 'Province')}</dt><dd>${T('فارس', 'Fars')}</dd><dt>${T('دوره', 'Period')}</dt><dd>${T('هخامنشی', 'Achaemenid')}</dd><dt>${T('اطمینان', 'Confidence')}</dt><dd><span class="badge badge-warning">${T('تأییدنشده', 'Unverified')}</span></dd></dl></div>`)}
${row('Pull quote', `<blockquote class="pull" style="margin:0;max-width:420px">${T('هر ادعا یک منبع دارد.', 'Every claim has a source.')}</blockquote>`)}
${row('TOC (default / current)', `<div class="toc" style="display:block;position:static;width:200px"><a href="#">${T('نگاه کلی', 'Overview')}</a><a class="on" href="#">${T('تاریخچه', 'History')}</a></div>`)}
${row('Timeline', `<div class="tl" style="grid-template-columns:repeat(2,1fr);width:420px"><div><span class="overline">۱</span><h3 class="t-h4">${T('هخامنشی', 'Achaemenid')}</h3></div><div><span class="overline">۲</span><h3 class="t-h4">${T('ساسانی', 'Sasanian')}</h3></div></div>`)}
${row('Map pin', ['default', 'hover/focus', 'selected'].map((s, i) => cell(s, `<svg width="70" height="40" viewBox="-35 -20 70 40" class="" style="background:none;border:0"><g class="pin${i === 2 ? ' sel' : ''}"><circle r="${i ? 12 : 9}" ${i === 1 ? 'style="stroke:var(--color-focus-ring);stroke-width:3"' : ''}/></g></svg>`)).join(''))}
${row('Gallery tile + caption', `<div class="masonry" style="columns:1;width:200px"><figure><div style="height:110px"></div><figcaption>${T('تخت جمشید · منبع: در دست تکمیل', 'Persepolis · source pending')}</figcaption></figure></div>`)}
${row('Note (design/unverified)', `<p class="note" style="max-width:360px">${T('متن تأییدنشده', 'Unverified text')}</p>`)}
</section>`; };
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA extended components (2.5)</title><link rel="stylesheet" href="../../packages/fonts/fonts.css"><link rel="stylesheet" href="../../packages/design-tokens/dist/tokens.css">
<style>${COMPONENT_CSS}${PAGE_CSS}body{background:#222;margin:0}.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(520px,1fr))}.panel{background:var(--color-bg-canvas);color:var(--color-text-primary);padding:28px;border:1px solid #000;min-width:0;overflow:hidden}.panel h3{font:600 20px var(--font-display);color:var(--color-text-accent);margin:0 0 16px}.r{margin:0 0 20px}.r h4{font:600 11px var(--font-en-body);letter-spacing:.12em;text-transform:uppercase;color:var(--color-text-secondary);margin:0 0 8px}.w{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}.c{display:flex;flex-direction:column;gap:4px}small{font:10px var(--font-en-body);color:var(--color-text-secondary)}.masonry figure>div{background:var(--color-bg-surface3)}</style>
<div class="panels">${[['dark', 'fa'], ['dark', 'en'], ['editorial', 'fa'], ['editorial', 'en']].map(([t, l]) => panel(t, l)).join('')}</div>`;
writeFileSync(new URL('./components-extended.html', import.meta.url), html);
console.log('components-extended.html built');
