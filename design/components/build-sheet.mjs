// Builds components-sheet.html: base components (Button, Card, Navigation, Footer, Badge, Filter, Lightbox)
// in every state, in 4 panels: Dark/en, Dark/fa (RTL), Editorial/en, Editorial/fa (RTL). Uses only token variables.
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(fileURLToPath(import.meta.url));
const LIB = resolve(ROOT, '../../packages/ui/svg-library');
const inline = (f) => readFileSync(resolve(LIB, f), 'utf8').replace(/ width="[\d.]+" height="[\d.]+"/, '');
const rosetteMark = inline('rosettes/rosette-mark.svg');
const divider = inline('dividers/divider-stepped.svg');

const T = {
  en: { dir: 'ltr', lang: 'en', btn: 'Explore Heritage', btn2: 'View details', btn3: 'Read more', loading: 'Loading', nav: ['Heritage', 'Explore Iran', 'Architecture', 'Journal', 'Gallery'], card: ['Persepolis', 'Fars · Achaemenid', 'UNESCO 1979'], badge: ['Cultural', 'Natural', 'Verified', 'Needs review', 'Error', 'Info'], filters: ['Cultural', 'Natural', 'Safavid', 'Sasanian', 'Fars'], footer: ['About', 'Contact', 'Privacy'], credit: 'Photo: Author name · Licence CC BY-SA 4.0', counter: '3 / 12', fav: 'Save', close: 'Close' },
  fa: { dir: 'rtl', lang: 'fa', btn: 'کاوش میراث', btn2: 'مشاهده جزئیات', btn3: 'ادامه مطلب', loading: 'در حال بارگذاری', nav: ['میراث', 'کاوش ایران', 'معماری', 'ژورنال', 'گالری'], card: ['تخت جمشید', 'فارس · هخامنشی', 'یونسکو ۱۳۵۸'], badge: ['فرهنگی', 'طبیعی', 'تأییدشده', 'نیازمند بازبینی', 'خطا', 'اطلاعات'], filters: ['فرهنگی', 'طبیعی', 'صفوی', 'ساسانی', 'فارس'], footer: ['درباره', 'تماس', 'حریم خصوصی'], credit: 'عکس: نام عکاس · مجوز CC BY-SA 4.0', counter: '۳ / ۱۲', fav: 'ذخیره', close: 'بستن' },
};
const states = ['default', 'hover', 'focus', 'active', 'disabled', 'loading'];
const btn = (v, s, label, size = 'md', t) => `<button class="btn btn-${v} btn-${size} is-${s}" ${s === 'disabled' ? 'disabled aria-disabled="true"' : ''} ${s === 'loading' ? 'aria-busy="true"' : ''}>${s === 'loading' ? `<span class="spin">${rosetteMark}</span>${t.loading}` : label}</button>`;
const panel = (theme, lang) => {
  const t = T[lang];
  const logo = theme === 'dark' ? 'on-dark' : 'on-light';
  const lockup = lang === 'fa' ? `../brand/logo/persiana-lockup-fa-${logo}.svg` : `../brand/logo/persiana-lockup-horizontal-${logo}.svg`;
  const row = (title, inner) => `<div class="row"><h4>${title}</h4><div class="wrap">${inner}</div></div>`;
  const buttons = ['primary', 'secondary', 'ghost'].map((v) => row(`Button · ${v}`, states.map((s) => `<div class="cell"><small>${s}</small>${btn(v, s, t.btn, 'md', t)}</div>`).join(''))).join('') +
    row('Button · sizes', ['sm', 'md', 'lg'].map((z) => `<div class="cell"><small>${z}</small>${btn('primary', 'default', t.btn2, z, t)}</div>`).join(''));
  const badges = row('Badge', [['accent', 0], ['accent', 1], ['success', 2], ['warning', 3], ['error', 4], ['info', 5]].map(([k, i]) => `<span class="badge badge-${k}">${i < 2 ? rosetteMark : ''}${t.badge[i]}</span>`).join(''));
  const chips = row('Filter chip', [['default', 0], ['hover', 1], ['selected', 2], ['focus', 3], ['disabled', 4]].map(([s, i]) => `<button class="chip is-${s}" ${s === 'selected' ? 'aria-pressed="true"' : ''} ${s === 'disabled' ? 'disabled' : ''}><small>${s}</small>${t.filters[i]}</button>`).join(''));
  const navLinks = (cur) => t.nav.map((n, i) => `<a class="nl ${i === 0 ? 'is-current' : ''} ${i === cur ? 'is-' + 'hover' : ''}" ${i === 0 ? 'aria-current="page"' : ''} href="#">${n}</a>`).join('');
  const header = row('Navigation · header (desktop)', `<header class="hdr"><img src="${lockup}" alt="PERSIANA" height="36"><nav aria-label="Main">${navLinks(1)}<a class="nl is-focus" href="#">${t.nav[4]}</a></nav><div class="hdr-end"><button class="chip lang">${lang === 'fa' ? 'EN' : 'فا'}</button><button class="btn btn-ghost btn-sm" aria-label="Search">⌕</button></div></header>`) +
    row('Navigation · header (mobile, menu open)', `<div class="mob"><div class="hdr hdr-m"><img src="../brand/logo/persiana-symbol-${logo}.svg" alt="PERSIANA" height="32"><button class="btn btn-ghost btn-sm is-focus" aria-expanded="true">☰</button></div><div class="drawer">${t.nav.map((n, i) => `<a class="nl ${i === 0 ? 'is-current' : ''}" href="#">${n}</a>`).join('')}</div></div>`);
  const card = (s) => `<article class="card is-${s}"><div class="card-img ${s === 'loading' ? 'skel' : ''}"><div class="photo"></div><span class="badge badge-accent">${t.badge[0]}</span></div>${s === 'loading' ? '<div class="skel line"></div><div class="skel line short"></div>' : `<h5>${t.card[0]}</h5><p class="meta">${t.card[1]}</p><div class="card-foot"><span class="badge badge-accent">${t.card[2]}</span><button class="btn btn-ghost btn-sm">${t.fav}</button></div>`}</article>`;
  const cards = row('Card · HeritageCard', ['default', 'hover', 'focus', 'loading'].map((s) => `<div class="cell"><small>${s}</small>${card(s)}</div>`).join(''));
  const footer = row('Footer', `<footer class="ftr"><div class="ftr-top"><img src="${lockup}" alt="PERSIANA" height="32"><nav>${t.footer.map((n) => `<a class="nl" href="#">${n}</a>`).join('')}</nav></div><div class="ftr-div">${divider}</div><p class="meta">© 2026 PERSIANA</p></footer>`);
  const lightbox = row('Lightbox', `<div class="lb"><div class="lb-top"><span class="meta">${t.counter}</span><button class="btn btn-ghost btn-sm is-focus">${t.close} ✕</button></div><div class="lb-body"><button class="btn btn-ghost btn-sm" aria-label="Previous">‹</button><div class="lb-img"></div><button class="btn btn-ghost btn-sm" aria-label="Next">›</button></div><p class="lb-credit">${t.credit}</p></div>`);
  return `<section class="panel" data-theme="${theme}" dir="${t.dir}" lang="${t.lang}"><h3>${theme === 'dark' ? 'Dark Luxury' : 'Editorial'} · ${lang === 'fa' ? 'fa (RTL)' : 'en (LTR)'}</h3>${buttons}${badges}${chips}${header}${cards}${footer}${lightbox}</section>`;
};
const css = `
*{box-sizing:border-box}body{margin:0;background:#222;font:15px/1.5 var(--font-body)}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(560px,1fr));gap:0}
.panel{min-width:0;overflow:hidden;background:var(--color-bg-canvas);color:var(--color-text-primary);padding:28px;font-family:var(--font-body);border:1px solid #000}
.panel h3{font:600 20px var(--font-display);color:var(--color-text-accent);margin:0 0 16px}
.row{margin:0 0 22px}.row h4{font:600 11px var(--font-en-body);letter-spacing:.12em;text-transform:uppercase;color:var(--color-text-secondary);margin:0 0 8px}
.wrap{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}.cell{display:flex;flex-direction:column;gap:4px}small{font-size:10px;color:var(--color-text-secondary);font-family:var(--font-en-body)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:var(--control-md);padding-inline:var(--space-6);border:var(--border-hairline) solid transparent;border-radius:var(--radius-xs);font:600 15px var(--font-body);cursor:pointer;transition:background-color var(--duration-fast) var(--ease-standard),border-color var(--duration-fast) var(--ease-standard),box-shadow var(--duration-fast) var(--ease-standard),transform var(--duration-fast) var(--ease-standard);color:var(--color-text-primary);background:transparent}
.btn-sm{min-height:var(--control-sm);padding-inline:var(--space-4);font-size:13.5px}.btn-lg{min-height:var(--control-lg);padding-inline:var(--space-8);font-size:16.5px}
.btn-primary{background:var(--color-accent-primary);color:var(--color-text-on-accent)}
.btn-primary:hover,.btn-primary.is-hover{background:var(--color-accent-primary-hover)}.btn-primary:active,.btn-primary.is-active{background:var(--color-accent-primary-active);transform:translateY(1px)}
.btn-secondary{border-color:var(--color-border-accent);color:var(--color-text-accent)}
.btn-secondary:hover,.btn-secondary.is-hover{background:var(--color-state-hover)}.btn-secondary:active,.btn-secondary.is-active{background:var(--color-state-active);transform:translateY(1px)}
.btn-ghost:hover,.btn-ghost.is-hover{background:var(--color-state-hover)}.btn-ghost:active,.btn-ghost.is-active{background:var(--color-state-active)}
.btn:focus-visible,.btn.is-focus,.chip:focus-visible,.chip.is-focus,.nl:focus-visible,.nl.is-focus,.card:focus-within,.card.is-focus{outline:none;box-shadow:0 0 0 var(--focus-ring-offset) var(--color-focus-offset),0 0 0 calc(var(--focus-ring-offset) + var(--focus-ring-width)) var(--color-focus-ring)}
.btn:disabled,.btn.is-disabled,.chip:disabled{background:var(--color-state-disabled-bg);color:var(--color-text-disabled);border-color:transparent;cursor:not-allowed}
.btn.is-loading{cursor:progress;opacity:.9}.spin svg{width:18px;height:18px;animation:r 6.4s linear infinite;color:currentColor}@keyframes r{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.spin svg{animation:none}.btn{transition:none}}
.badge{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;min-height:24px;border-radius:var(--radius-pill);font:600 12px var(--font-body);border:1px solid var(--color-border-subtle)}.badge svg{width:14px;height:14px}
.badge-accent{color:var(--color-text-accent);background:var(--color-state-selected);border-color:var(--color-border-accent)}
.badge-success{color:var(--color-status-success-fg);background:var(--color-status-success-bg)}.badge-warning{color:var(--color-status-warning-fg);background:var(--color-status-warning-bg)}
.badge-error{color:var(--color-status-error-fg);background:var(--color-status-error-bg)}.badge-info{color:var(--color-status-info-fg);background:var(--color-status-info-bg)}
.chip{display:inline-flex;flex-direction:column;align-items:center;gap:2px;min-height:var(--control-md);padding:4px var(--space-4);border:1px solid var(--color-border-strong);border-radius:var(--radius-pill);background:transparent;color:var(--color-text-primary);font:500 14px var(--font-body);cursor:pointer}
.chip small{font-size:9px}.chip:hover,.chip.is-hover{background:var(--color-state-hover);border-color:var(--color-border-accent)}
.chip[aria-pressed=true],.chip.is-selected{background:var(--color-state-selected);border-color:var(--color-border-accent);color:var(--color-text-accent)}
.chip.lang{min-height:var(--control-sm);padding:2px 12px}
.hdr{display:flex;flex-wrap:wrap;row-gap:4px;align-items:center;justify-content:space-between;gap:16px;min-height:var(--header-height);padding-inline:var(--space-6);border-bottom:1px solid var(--color-border-subtle);background:var(--color-bg-surface1);flex:1;min-width:100%}
.hdr nav{display:flex;flex-wrap:wrap;gap:0}.hdr-end{display:flex;gap:8px;align-items:center}.hdr-m{min-height:64px;min-width:0}
.nl{display:inline-flex;align-items:center;min-height:var(--tap-target);padding-inline:var(--space-2);white-space:nowrap;color:var(--color-text-primary);text-decoration:none;font:500 14.5px var(--font-body);border-bottom:2px solid transparent}
.nl:hover,.nl.is-hover{color:var(--color-text-accent);background:var(--color-state-hover)}.nl.is-current{color:var(--color-text-accent);border-bottom-color:var(--color-border-accent)}
.mob{width:340px;border:1px solid var(--color-border-subtle);background:var(--color-bg-surface1)}.drawer{display:flex;flex-direction:column;padding:8px var(--space-4) var(--space-4)}
.card{width:220px;background:var(--color-bg-surface1);border:1px solid var(--color-border-subtle);border-radius:var(--radius-sm);padding:12px;display:flex;flex-direction:column;gap:6px;transition:transform var(--duration-base) var(--ease-standard),box-shadow var(--duration-base) var(--ease-standard),border-color var(--duration-base) var(--ease-standard)}
.card:hover,.card.is-hover{transform:translateY(-4px);border-color:var(--color-border-accent);box-shadow:var(--shadow-glow)}
.card-img{position:relative;height:150px}.card-img .photo{position:absolute;inset:0;background:linear-gradient(160deg,var(--color-bg-surface3),var(--color-bg-surface2) 55%,var(--color-ornament-subtle));clip-path:path('M0 150V60A110 60 0 0 1 196 60V150Z')}
.card-img .badge{position:absolute;inset-block-start:8px;inset-inline-start:8px}.card h5{margin:6px 0 0;font:600 var(--text-h4-size)/var(--text-h4-lh) var(--font-display)}.meta{margin:0;color:var(--color-text-secondary);font-size:13px}
.card-foot{display:flex;justify-content:space-between;align-items:center;margin-top:6px}
.skel{background:linear-gradient(90deg,var(--color-state-hover),var(--color-state-active),var(--color-state-hover));background-size:200% 100%;animation:sh 1.6s linear infinite;border-radius:var(--radius-sm)}.skel.line{height:12px}.skel.short{width:60%}@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}.card{transition:none}}
.ftr{border-top:1px solid var(--color-border-subtle);background:var(--color-bg-surface1);padding:var(--space-6);width:100%}.ftr-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}.ftr nav{display:flex}.ftr-div{color:var(--color-ornament-primary);margin:12px auto;max-width:480px}.ftr-div svg{width:100%;height:auto;display:block}
.lb{width:100%;background:var(--color-bg-scrim);padding:12px 16px;border-radius:var(--radius-sm);color:var(--color-text-on-overlay)}.lb .meta,.lb .btn{color:var(--color-text-on-overlay)}
.lb-top{display:flex;justify-content:space-between;align-items:center}.lb-body{display:flex;align-items:center;gap:12px}.lb-img{flex:1;height:150px;background:linear-gradient(160deg,var(--color-bg-surface3),var(--color-bg-surface1));clip-path:path('M0 150V0H400V150Z')}
.lb-credit{margin:8px 0 0;font-size:12.5px;color:var(--color-text-on-overlay)}
`;
writeFileSync(resolve(ROOT, 'components-sheet.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA base components (Phase 2.5)</title><link rel="stylesheet" href="../../packages/fonts/fonts.css"><link rel="stylesheet" href="../../packages/design-tokens/dist/tokens.css"><style>${css}</style></head><body><div class="panels">${panel('dark', 'en')}${panel('dark', 'fa')}${panel('editorial', 'en')}${panel('editorial', 'fa')}</div></body></html>`);
console.log('components-sheet.html built');
