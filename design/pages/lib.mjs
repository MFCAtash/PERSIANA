// Shared shell + CSS for the Phase 2.8 high-fidelity pages. Every value comes from tokens (gate: design/review/gate.mjs).
import { readFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const sheet = readFileSync(new URL('../components/components-sheet.html', here), 'utf8');
// reuse the real component CSS (buttons, chips, header, cards, footer, lightbox…) from the 2.5 sheet
const COMPONENT_CSS = sheet.slice(sheet.indexOf('.btn{'), sheet.indexOf('</style>')).replace(/\.panels[^\n]*\n|\.panel[^\n]*\n|\.row[^\n]*\n|\.wrap[^\n]*\n/g, '');

export const PAGE_CSS = `
*{box-sizing:border-box}html{scroll-behavior:smooth}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--color-bg-canvas);color:var(--color-text-primary);font:var(--text-body-weight) var(--text-body-size)/var(--text-body-lh) var(--font-body);-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:var(--color-text-link)}a:hover{color:var(--color-text-link-hover)}
a.btn,a.chip,a.nl,.card a,.brand{text-decoration:none}h1,h2{text-wrap:balance}
h1,h2,h3,h4{font-family:var(--font-display);margin:0;font-weight:var(--weight-bold)}
.skip{position:absolute;inset-inline-start:var(--space-4);inset-block-start:-100px;z-index:var(--z-skip-link);background:var(--color-accent-primary);color:var(--color-text-on-accent);padding:var(--space-3) var(--space-5);border-radius:var(--radius-xs)}.skip:focus{inset-block-start:var(--space-3)}
.wrap{max-width:var(--container-xl);margin-inline:auto;padding-inline:var(--gutter)}.prose{max-width:var(--container-prose)}
.sec{padding-block:var(--section-y)}.ui{font-family:var(--font-ui)}
.overline{font:var(--text-overline-weight) var(--text-overline-size)/var(--text-overline-lh) var(--font-ui);color:var(--color-text-accent);letter-spacing:var(--text-overline-tracking);margin:0 0 var(--space-3)}
.t-display{font-size:var(--text-display-size);line-height:var(--text-display-lh)}.t-h1{font-size:var(--text-h1-size);line-height:var(--text-h1-lh)}.t-h2{font-size:var(--text-h2-size);line-height:var(--text-h2-lh)}.t-h3{font-size:var(--text-h3-size);line-height:var(--text-h3-lh)}.t-h4{font-size:var(--text-h4-size);line-height:var(--text-h4-lh)}
.lead{font-size:var(--text-body-lg-size);line-height:var(--text-body-lg-lh);color:var(--color-text-secondary);max-width:var(--container-prose)}
.muted{color:var(--color-text-secondary)}.cap{font:var(--text-caption-weight) var(--text-caption-size)/var(--text-caption-lh) var(--font-ui);color:var(--color-text-secondary)}
/* header */
.site-hdr{position:sticky;inset-block-start:0;z-index:var(--z-header);background:var(--color-bg-surface1);border-bottom:1px solid var(--color-border-subtle)}
.site-hdr .in{display:flex;align-items:center;justify-content:space-between;gap:var(--space-4);min-height:var(--header-height)}
.brand img{height:40px;width:auto}.site-hdr .in > nav{display:none;gap:var(--space-1)}.site-hdr .nl{font-family:var(--font-ui);font-size:1.05em}
.hdr-end{display:flex;gap:var(--space-2);align-items:center}.menu-btn{min-width:var(--tap-target)}
@media (min-width:1024px){.site-hdr .in > nav{display:flex}.menu-btn{display:none}.brand img{height:44px}}
/* hero + arch */
.hero{position:relative;overflow:hidden}.hero .grid{display:grid;gap:var(--space-8);align-items:center}
@media (min-width:1024px){.hero .grid{grid-template-columns:1.05fr .95fr;gap:var(--space-16)}}
.arch{position:relative;aspect-ratio:4/5;max-width:520px;width:100%;margin-inline:auto;border-radius:50% 50% 0 0/38% 38% 0 0;overflow:hidden;border:1px solid var(--color-border-accent);box-shadow:var(--shadow-lg);background:var(--color-bg-surface2)}
.arch img{width:100%;height:100%;object-fit:cover}.arch::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,var(--color-bg-overlay),transparent 45%)}
.arch-cap{position:absolute;z-index:1;inset-inline:var(--space-4);inset-block-end:var(--space-3);font:var(--text-caption-size)/1.5 var(--font-ui);color:var(--color-text-on-overlay)}
.cta{display:flex;flex-wrap:wrap;gap:var(--space-3);margin-block-start:var(--space-6)}
.div{display:block;width:100%;max-width:560px;height:auto;margin-block:var(--space-6)}.div.c{margin-inline:auto}
.frieze{height:24px;background-repeat:repeat-x;background-size:auto 24px;opacity:var(--ornament-opacity-frieze)}
/* sections */
.sec-head{display:flex;justify-content:space-between;align-items:flex-end;gap:var(--space-4);margin-block-end:var(--space-8);flex-wrap:wrap}
.cards{display:grid;gap:var(--space-6);grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.cards .card{width:auto}
.card a{color:inherit;text-decoration:none}.card .card-img{height:200px}.card .card-img .photo{clip-path:none;border-radius:50% 50% 0 0/42% 42% 0 0;overflow:hidden}.card .card-img .photo img{width:100%;height:100%;object-fit:cover}
.card h3{font:var(--weight-bold) var(--text-h4-size)/var(--text-h4-lh) var(--font-display)}
.split{display:grid;gap:var(--space-8)}@media (min-width:1024px){.split{grid-template-columns:1fr 1fr;gap:var(--space-16);align-items:center}}
.panel2{background:var(--color-bg-surface1);border:1px solid var(--color-border-subtle);border-radius:var(--radius-sm);padding:var(--space-6)}
.stat{display:flex;gap:var(--space-8);flex-wrap:wrap}.stat b{display:block;font:var(--weight-bold) var(--text-h2-size)/1 var(--font-display);color:var(--color-text-accent)}
/* filters / search */
.toolbar{display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;margin-block-end:var(--space-6)}
.field{display:flex;flex-direction:column;gap:var(--space-2)}.field label{font:var(--weight-medium) 1em var(--font-ui)}
.input{min-height:var(--control-md);padding-inline:var(--space-4);background:var(--color-bg-surface1);color:var(--color-text-primary);border:1px solid var(--color-border-strong);border-radius:var(--radius-xs);font:inherit;width:100%}
textarea.input{padding-block:var(--space-3);min-height:140px}.input:focus-visible{outline:none;box-shadow:0 0 0 var(--focus-ring-offset) var(--color-focus-offset),0 0 0 calc(var(--focus-ring-offset) + var(--focus-ring-width)) var(--color-focus-ring)}
.input[aria-invalid=true]{border-color:var(--color-status-error-fg)}.err{color:var(--color-status-error-fg);font:var(--text-caption-size) var(--font-ui)}
.search{position:relative;flex:1;min-width:240px}
/* editorial detail */
.detail{display:grid;gap:var(--space-8)}@media (min-width:1024px){.detail{grid-template-columns:240px minmax(0,1fr) 300px;gap:var(--space-12)}}
.toc{position:sticky;inset-block-start:calc(var(--header-height) + var(--space-6));align-self:start;font-family:var(--font-ui);display:none}@media (min-width:1024px){.toc{display:block}}
.toc a{display:block;padding-block:var(--space-2);text-decoration:none;color:var(--color-text-secondary);border-inline-start:2px solid var(--color-border-subtle);padding-inline-start:var(--space-4)}.toc a.on{color:var(--color-text-accent);border-color:var(--color-border-accent)}
.facts{background:var(--color-bg-surface1);border:1px solid var(--color-border-subtle);border-radius:var(--radius-sm);padding:var(--space-5);align-self:start}
.facts dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:var(--space-2) var(--space-4)}.facts dt{color:var(--color-text-secondary);font-family:var(--font-ui)}.facts dd{margin:0;font-weight:var(--weight-semibold)}
.article h2{font-size:var(--text-h2-size);line-height:var(--text-h2-lh);margin-block:var(--space-10) var(--space-4)}.article p{max-width:var(--container-prose)}
.pull{border-inline-start:3px solid var(--color-border-accent);padding-inline-start:var(--space-6);margin-block:var(--space-8);font:var(--weight-semibold) var(--text-h3-size)/var(--text-h3-lh) var(--font-display);color:var(--color-text-accent-strong)}
figure{margin:var(--space-8) 0}figcaption{margin-block-start:var(--space-2)}
.src{font-family:var(--font-ui);padding-inline-start:var(--space-6)}
.hero-ed{position:relative;border-radius:var(--radius-sm);overflow:hidden;min-height:46vh;display:flex;align-items:flex-end;background:var(--color-bg-surface3)}
.hero-ed img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hero-ed::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,var(--color-bg-scrim),transparent 70%)}
.hero-ed .txt{position:relative;z-index:1;padding:var(--space-8);color:var(--color-text-on-overlay)}.hero-ed h1{color:var(--color-text-on-overlay)}.hero-ed .overline{color:var(--color-text-on-overlay)}
.crumbs{display:flex;gap:var(--space-2);flex-wrap:wrap;font:var(--text-caption-size) var(--font-ui);color:var(--color-text-secondary);margin-block-end:var(--space-4)}.crumbs a{color:inherit}
/* timeline */
.tl{display:grid;gap:var(--space-6);counter-reset:t}@media (min-width:1024px){.tl{grid-template-columns:repeat(4,1fr)}}
.tl>div{border-block-start:2px solid var(--color-border-accent);padding-block-start:var(--space-4)}
/* map */
.map{display:grid;gap:var(--space-6)}@media (min-width:1024px){.map{grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr)}}
.map svg{width:100%;height:auto;background:var(--color-bg-surface1);border:1px solid var(--color-border-subtle);border-radius:var(--radius-sm)}
.pin{cursor:pointer}.pin circle{fill:var(--color-accent-primary);stroke:var(--color-bg-canvas);stroke-width:2}.pin:focus-visible circle,.pin.sel circle{stroke:var(--color-focus-ring);stroke-width:4}
.list{list-style:none;margin:0;padding:0;display:grid;gap:var(--space-2)}.list a{display:flex;justify-content:space-between;gap:var(--space-3);min-height:var(--tap-target);align-items:center;padding-inline:var(--space-4);border:1px solid var(--color-border-subtle);border-radius:var(--radius-xs);text-decoration:none;color:var(--color-text-primary);background:var(--color-bg-surface1)}.list a:hover,.list a.sel{border-color:var(--color-border-accent);background:var(--color-state-selected)}
/* gallery */
.masonry{columns:2 160px;column-gap:var(--space-4)}@media (min-width:1024px){.masonry{columns:4}}
.masonry figure{break-inside:avoid;margin:0 0 var(--space-4);border-radius:var(--radius-xs);overflow:hidden;position:relative;background:var(--color-bg-surface2)}.masonry img{width:100%;height:auto}
.masonry figcaption{position:absolute;inset-inline:0;inset-block-end:0;padding:var(--space-2) var(--space-3);background:var(--color-bg-scrim);color:var(--color-text-on-overlay);font:12px var(--font-ui)}
/* 404 */
.nf{min-height:70vh;display:grid;place-items:center;text-align:center;position:relative}.nf .num{font:var(--weight-bold) clamp(6rem,22vw,14rem)/1 var(--font-display);color:var(--color-text-accent)}
.bgpat{position:absolute;inset:0;opacity:var(--ornament-opacity-pattern);background-repeat:repeat;pointer-events:none}
/* footer */
.site-ftr{margin-block-start:var(--space-16);background:var(--color-bg-surface1);border-top:1px solid var(--color-border-subtle);padding-block:var(--space-10)}.site-ftr .cols{display:grid;gap:var(--space-8);grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.site-ftr h4{font:var(--weight-semibold) 1em var(--font-ui);color:var(--color-text-accent);margin-block-end:var(--space-3)}.site-ftr a{display:block;padding-block:var(--space-1);color:var(--color-text-secondary);text-decoration:none;font-family:var(--font-ui)}.site-ftr a:hover{color:var(--color-text-accent)}
.note{font:12px var(--font-ui);color:var(--color-text-secondary);border:1px dashed var(--color-border-strong);padding:var(--space-2) var(--space-3);border-radius:var(--radius-xs);margin-block:var(--space-4)}
`;

const NAV = [['home', 'خانه', 'Home'], ['listing', 'آثار میراث', 'Heritage'], ['architecture', 'معماری', 'Architecture'], ['explore', 'کاوش ایران', 'Explore Iran'], ['journal', 'ژورنال', 'Journal'], ['gallery', 'گالری', 'Gallery'], ['about', 'درباره', 'About']];

export function shell({ page, lang, theme, title, body, current }) {
  const fa = lang === 'fa', T = (a, b) => (fa ? a : b), other = fa ? 'en' : 'fa';
  const L = theme === 'dark' ? 'on-dark' : 'on-light';
  const logo = fa ? `../brand/logo/persiana-lockup-fa-${L}.svg` : `../brand/logo/persiana-lockup-horizontal-${L}.svg`;
  const nav = NAV.map(([k, a, b]) => `<a class="nl${current === k ? ' is-current' : ''}" href="${k}.${lang}.html"${current === k ? ' aria-current="page"' : ''}>${T(a, b)}</a>`).join('');
  const orn = (n) => `../../packages/ui/svg-library/themed/${theme === 'dark' ? 'dark' : 'editorial'}/${n}`;
  return `<!doctype html>
<html lang="${lang}" dir="${fa ? 'rtl' : 'ltr'}" data-theme="${theme}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} — ${T('میراث پارسی', 'PERSIANA')}</title>
<meta name="description" content="${T('طراحی نمونهٔ صفحه — فاز ۲.۸', 'Design comp — Phase 2.8')}">
<link rel="stylesheet" href="../../packages/fonts/fonts.css"><link rel="stylesheet" href="../../packages/design-tokens/dist/tokens.css">
<style>${COMPONENT_CSS}${PAGE_CSS}</style></head>
<body data-page="${page}">
<a class="skip" href="#main">${T('پرش به محتوا', 'Skip to content')}</a>
<header class="site-hdr"><div class="wrap in">
  <a class="brand" href="home.${lang}.html"><img src="${logo}" alt="${T('میراث پارسی', 'PERSIANA')}"></a>
  <nav aria-label="${T('ناوبری اصلی', 'Main')}">${nav}</nav>
  <div class="hdr-end"><a class="chip lang" lang="${other}" href="${page}.${other}.html" hreflang="${other}">${fa ? 'EN' : 'فا'}</a><button class="btn btn-ghost menu-btn" type="button" aria-label="${T('منو', 'Menu')}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg></button></div>
</div></header>
<main id="main">${body(orn)}</main>
<footer class="site-ftr"><div class="wrap">
  <div class="frieze" data-sig="frieze" style="background-image:url('${orn('friezes/frieze-stepped-tile.svg')}')" role="presentation"></div>
  <div class="cols" style="margin-block-start:var(--space-8)">
    <div><img src="${logo}" alt="" style="height:44px;margin-block-end:var(--space-3)"><p class="cap">${T('وبگاه دوزبانهٔ میراث فرهنگی و طبیعی ایران. نمونهٔ طراحی؛ محتوا تأییدنشده.', 'A bilingual site on Iran’s cultural and natural heritage. Design comp; content unverified.')}</p></div>
    <div><h4>${T('کاوش', 'Explore')}</h4><a href="listing.${lang}.html">${T('آثار میراث', 'Heritage')}</a><a href="explore.${lang}.html">${T('نقشه', 'Map')}</a><a href="gallery.${lang}.html">${T('گالری', 'Gallery')}</a></div>
    <div><h4>${T('بیشتر', 'More')}</h4><a href="journal.${lang}.html">${T('ژورنال', 'Journal')}</a><a href="about.${lang}.html">${T('درباره', 'About')}</a><a href="about.${lang}.html#contact">${T('تماس', 'Contact')}</a></div>
  </div><p class="cap" style="margin-block-start:var(--space-8)">${T('منبع و مجوز تصاویر در فاز انتشار تکمیل می‌شود.', 'Image sources and licences are completed before release.')}</p>
</div></footer></body></html>`;
}
export { COMPONENT_CSS };
