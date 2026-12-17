#!/usr/bin/env node
/**
 * Builds the curated PERSIANA cover and poster collection.
 *
 * One hero cover plus fourteen plates, drawn entirely from the repository:
 * real screenshots of the Persian static export, the project's own palette,
 * the Faravahar symbol and the bundled fonts. No network request is made.
 *
 *   node scripts/readme-art.mjs
 *   → docs/media/covers/cover.png
 *   → docs/media/covers/poster-01.png … poster-14.png
 *
 *   node scripts/readme-art.mjs --only=cover,02
 *   → rebuild selected plates while iterating
 */
import { createServer } from 'node:http';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const exportDir = join(root, 'apps', 'web', 'out');
const coversDir = join(root, 'docs', 'media', 'covers');
const tmp = join(root, '.tmp', 'readme-art');

const onlyArg = process.argv.find((arg) => arg.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').map((v) => v.trim())) : null;
const wants = (id) => !only || only.has(id);

const font = (name) => readFile(join(root, 'packages', 'fonts', 'web', name));
const [cormorant, cormorantItalic, garamondItalic, amiri, amiriBold, gulzar] = await Promise.all([
  font('CormorantGaramond-VF.woff2'),
  font('CormorantGaramond-Italic-VF.woff2'),
  font('EBGaramond-Italic-VF.woff2'),
  font('Amiri-Regular.woff2'),
  font('Amiri-Bold.woff2'),
  font('Gulzar-Regular.woff2'),
]);
const symbolSvg = await readFile(join(root, 'apps', 'web', 'public', 'brand', 'persiana-symbol-on-dark.svg'), 'utf8');
const familySource = JSON.parse(await readFile(join(root, 'packages', 'design-tokens', 'src', 'theme-families.source.json'), 'utf8'));

const face = (family, style, data, weight = '100 900') =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');font-display:block}`;
const FONTS = [
  face('Cormorant', 'normal', cormorant),
  face('Cormorant', 'italic', cormorantItalic),
  face('Garamond', 'italic', garamondItalic),
  face('Amiri', 'normal', amiri, '400'),
  face('Amiri', 'normal', amiriBold, '700'),
  face('Gulzar', 'normal', gulzar, '400'),
].join('\n');

const esc = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const image = (data) => `data:image/jpeg;base64,${data.toString('base64')}`;

const STAR_PATTERN = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><g fill="none" stroke="#C9A45C" stroke-opacity=".07" stroke-width="1"><path d="M80 8 92 56 132 44 104 80 132 116 92 104 80 152 68 104 28 116 56 80 28 44 68 56Z"/><circle cx="80" cy="80" r="31"/><circle cx="80" cy="80" r="52" stroke-dasharray="2 10"/></g></svg>`);

const BASE_CSS = `
  :root{
    --ink:#F5F0E4;--ink-soft:#D8CFBE;--muted:#A79D8E;--gold:#C9A45C;--champagne:#EBD9AE;
    --lapis:#08121E;--lapis-2:#0D1C2B;--turquoise:#3DB4BA;--line:rgba(201,164,92,.32);
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;background:#070D15}
  body{font-family:'Cormorant',serif;color:var(--ink);-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
  .canvas{position:relative;overflow:hidden;isolation:isolate;background:
    radial-gradient(115% 75% at 50% -12%,rgba(47,125,151,.30) 0%,rgba(18,51,78,.34) 32%,transparent 66%),
    radial-gradient(90% 68% at 102% 104%,rgba(201,164,92,.16) 0%,transparent 58%),
    radial-gradient(65% 50% at -10% 85%,rgba(61,180,186,.10) 0%,transparent 58%),
    linear-gradient(158deg,#0B1B2A 0%,#08131F 48%,#0D0B09 100%);}
  .canvas::before{content:'';position:absolute;inset:0;background-image:url("data:image/svg+xml,${STAR_PATTERN}");background-size:160px 160px;opacity:.9;mask-image:linear-gradient(to bottom,rgba(0,0,0,.82),transparent 72%);pointer-events:none;z-index:-1}
  .canvas::after{content:'';position:absolute;inset:0;background:
    linear-gradient(90deg,transparent 49.93%,rgba(201,164,92,.09) 50%,transparent 50.07%),
    linear-gradient(0deg,transparent 49.93%,rgba(201,164,92,.06) 50%,transparent 50.07%);
    opacity:.55;pointer-events:none;z-index:-1}
  .frame{position:absolute;inset:40px;border:1px solid rgba(201,164,92,.58);pointer-events:none;z-index:8}
  .frame::before{content:'';position:absolute;inset:12px;border:1px solid rgba(201,164,92,.20)}
  .corner{position:absolute;width:92px;height:92px;border:1px solid rgba(232,213,166,.88);z-index:9;pointer-events:none}
  .corner.tl{top:40px;left:40px;border-right:0;border-bottom:0}
  .corner.tr{top:40px;right:40px;border-left:0;border-bottom:0}
  .corner.bl{bottom:40px;left:40px;border-right:0;border-top:0}
  .corner.br{bottom:40px;right:40px;border-left:0;border-top:0}
  .symbol svg{display:block;width:100%;height:100%}
  .kicker{font-family:'Garamond',serif;font-style:italic;letter-spacing:.30em;text-transform:uppercase;color:var(--gold);font-size:18px}
  .fa{direction:rtl;unicode-bidi:isolate;font-family:'Amiri',serif;color:var(--champagne);line-height:1.45}
  .rule{height:1px;background:linear-gradient(90deg,transparent,rgba(201,164,92,.34) 10%,#E8D5A6 50%,rgba(201,164,92,.34) 90%,transparent)}
  .shamsa{position:absolute;pointer-events:none;z-index:-1;opacity:.28}
  .shamsa svg{display:block;width:100%;height:100%}
  .brandline{display:flex;align-items:center;gap:20px}
  .wordmark{font-family:'Cormorant',serif;font-weight:600;letter-spacing:.40em;color:var(--ink);white-space:nowrap}
  .plate-no{font-family:'Garamond',serif;font-style:italic;letter-spacing:.28em;text-transform:uppercase;color:var(--muted)}
  .browser-dots{display:flex;gap:6px}
  .browser-dots i{width:8px;height:8px;border-radius:50%;background:#4E5965;display:block}
  .browser-dots i:nth-child(1){background:#A95C4B}.browser-dots i:nth-child(2){background:#B8974E}.browser-dots i:nth-child(3){background:#4B8168}
`;

const SHAMSA = (size = 900, color = '#C9A45C') => `<svg viewBox="0 0 600 600" fill="none" stroke="${color}" stroke-width="1" aria-hidden="true">
  <circle cx="300" cy="300" r="282" opacity=".20"/><circle cx="300" cy="300" r="258" opacity=".10" stroke-dasharray="2 10"/>
  <circle cx="300" cy="300" r="170" opacity=".18"/>
  <g transform="translate(300 300)">
    ${Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const x1 = Math.cos(a) * 84, y1 = Math.sin(a) * 84;
      const x2 = Math.cos(a) * 276, y2 = Math.sin(a) * 276;
      return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" opacity="${i % 2 ? '.15' : '.30'}"/>`;
    }).join('')}
    <path d="M0-202 42-122 122-80 42-38 0 42-42-38-122-80-42-122Z" opacity=".32"/>
    <path d="M0-202 0 42 M-122-80 122-80" opacity=".12"/>
    <circle r="64" opacity=".30"/><circle r="16" opacity=".55"/>
  </g>
</svg>`;

/* ------------------------------------------------------------------ */
/*  Screenshots: real pages from the local static export              */
/* ------------------------------------------------------------------ */

const SHOT_ROUTES = {
  home:       { path: 'fa/',                                     route: '/fa/',                    scroll: 0,    label: 'The front door' },
  works:      { path: 'fa/works/',                               route: '/fa/works/',              scroll: 430,  label: 'Heritage atlas' },
  persepolis: { path: 'fa/works/persepolis/',                    route: '/fa/works/persepolis/',   scroll: 0,    label: 'Persepolis' },
  kings:      { path: 'fa/kings/',                               route: '/fa/kings/',              scroll: 470,  label: 'Kings of Iran' },
  empires:    { path: 'fa/empires/',                             route: '/fa/empires/',            scroll: 450,  label: 'Empires & governments' },
  explore:    { path: 'fa/explore/',                             route: '/fa/explore/',            scroll: 450,  label: 'Explore' },
  timeline:   { path: 'fa/timeline/',                            route: '/fa/timeline/',           scroll: 460,  label: 'Timeline' },
  gallery:    { path: 'fa/gallery/',                             route: '/fa/gallery/',            scroll: 430,  label: 'Gallery' },
  journal:    { path: 'fa/journal/',                             route: '/fa/journal/',            scroll: 150,  label: 'The journal' },
  design:     { path: 'fa/design/',                              route: '/fa/design/',             scroll: 120,  label: 'The design system' },
};

/* ------------------------------------------------------------------ */
/*  The cover — a gate, a contact sheet and one index                 */
/* ------------------------------------------------------------------ */

const cover = (shots) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${BASE_CSS}
  .canvas{width:2400px;height:1350px}
  .topbar{position:absolute;top:82px;left:132px;right:132px;display:flex;align-items:center;justify-content:space-between;z-index:7}
  .brandline .symbol{width:88px;height:88px;filter:drop-shadow(0 0 22px rgba(201,164,92,.28))}
  .brandline .wordmark{font-size:29px}
  .brandline .sub{font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);margin-top:4px}
  .topright{text-align:right}
  .topright .plate-no{font-size:15px}
  .topright .year{font-family:'Cormorant',serif;font-size:23px;letter-spacing:.22em;color:var(--champagne);margin-top:5px}
  .left{position:absolute;left:138px;top:280px;width:740px;z-index:5}
  .left .kicker{font-size:20px;margin-bottom:25px}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:132px;line-height:.86;letter-spacing:.075em;margin-left:.04em;white-space:nowrap;
    background:linear-gradient(180deg,#FFF5D8 0%,#EEDCB2 30%,#C9A45C 67%,#987238 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 10px 34px rgba(0,0,0,.45))}
  .left .fa{font-size:72px;margin-top:18px}
  .left .rule{width:440px;margin:38px 0 31px}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:29px;line-height:1.55;color:var(--ink-soft);max-width:690px}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-top:44px;max-width:720px}
  .stat b{display:block;font-family:'Cormorant',serif;font-size:54px;font-weight:600;line-height:1;color:var(--champagne)}
  .stat span{display:block;font-family:'Garamond',serif;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-top:9px}
  .meta{position:absolute;left:138px;bottom:158px;font-family:'Garamond',serif;font-size:14px;letter-spacing:.21em;text-transform:uppercase;color:rgba(216,207,190,.75);z-index:5}
  .meta b{color:var(--gold);font-weight:400}
  .shamsa-a{width:980px;height:980px;left:640px;top:-120px;opacity:.24}
  .iwan-wrap{position:absolute;left:920px;top:190px;width:1010px;height:1000px;z-index:4;filter:drop-shadow(0 34px 55px rgba(0,0,0,.48))}
  .iwan{position:absolute;inset:0;background:linear-gradient(160deg,#E8D5A6,#C9A45C 38%,#7E5D2A 100%);clip-path:url(#iwanClip)}
  .iwan-inner{position:absolute;inset:7px;overflow:hidden;background:#08111B;clip-path:url(#iwanClip);display:flex;flex-direction:column}
  .iwan-shot{position:relative;width:100%;height:568px;overflow:hidden;background:#0B1521;flex:none}
  .iwan-shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center}
  .iwan-shot::before{content:'';position:absolute;left:0;right:0;top:0;height:88px;background:linear-gradient(to bottom,#08111B 0%,rgba(8,17,27,.72) 48%,transparent 100%);z-index:2;pointer-events:none}
  .iwan-shot::after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,transparent 45%,rgba(8,17,27,.94) 100%);pointer-events:none}
  .iwan-caption{position:absolute;left:34px;right:34px;bottom:22px;display:flex;justify-content:space-between;align-items:center;z-index:2;font-family:'Garamond',serif;font-style:italic;font-size:15px;letter-spacing:.12em;color:rgba(245,240,228,.82)}
  .iwan-caption b{color:var(--champagne);font-weight:400;letter-spacing:.18em;text-transform:uppercase}
  .iwan-body{position:relative;flex:1;padding:44px 56px 48px;background:
    radial-gradient(100% 100% at 50% 0%,rgba(62,155,165,.18),transparent 62%),
    linear-gradient(180deg,#0A1622,#0A0E13)}
  .iwan-body .kicker{font-size:15px;letter-spacing:.26em}
  .iwan-body h2{font-family:'Cormorant',serif;font-size:55px;font-weight:600;line-height:1.02;margin-top:13px;color:var(--ink);letter-spacing:.01em}
  .iwan-body p{font-family:'Garamond',serif;font-style:italic;font-size:21px;line-height:1.55;color:var(--ink-soft);margin-top:11px;max-width:790px}
  .iwan-tags{display:flex;gap:9px;flex-wrap:wrap;margin-top:24px}
  .iwan-tags span{border:1px solid rgba(201,164,92,.33);padding:6px 13px;border-radius:999px;font-family:'Garamond',serif;font-size:13px;letter-spacing:.13em;text-transform:uppercase;color:var(--champagne);background:rgba(201,164,92,.05)}
  .index{position:absolute;right:128px;top:247px;width:318px;z-index:6}
  .index-title{display:flex;align-items:center;gap:13px;font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--gold);margin-bottom:17px}
  .index-title::after{content:'';height:1px;flex:1;background:linear-gradient(90deg,rgba(201,164,92,.46),transparent)}
  .row{display:grid;grid-template-columns:86px 1fr;gap:12px;align-items:center;padding:7px 0;border-top:1px solid rgba(201,164,92,.13)}
  .thumb{width:86px;height:48px;border:1px solid rgba(201,164,92,.33);background-size:280% auto;background-position:center 46%;background-repeat:no-repeat;filter:saturate(.84) contrast(1.05);box-shadow:0 4px 12px rgba(0,0,0,.35)}
  .row .n{font-family:'Garamond',serif;font-style:italic;font-size:11px;letter-spacing:.16em;color:var(--gold)}
  .row .en{font-family:'Cormorant',serif;font-size:20px;line-height:1.05;color:var(--ink);margin-top:1px}
  .row .fa{font-family:'Amiri',serif;font-size:16px;line-height:1.2;color:var(--champagne);margin-top:2px}
  .index-foot{margin-top:15px;padding-top:14px;border-top:1px solid rgba(201,164,92,.24);font-family:'Garamond',serif;font-style:italic;font-size:13px;line-height:1.5;color:var(--muted)}
  .footer{position:absolute;left:138px;right:138px;bottom:82px;display:flex;justify-content:space-between;align-items:center;font-family:'Garamond',serif;font-size:13px;letter-spacing:.19em;text-transform:uppercase;color:rgba(167,157,142,.82);z-index:7}
  .footer b{color:var(--gold);font-weight:400}
  .footer .mid{color:rgba(235,217,174,.80)}
</style></head><body><main class="canvas">
  <svg width="0" height="0" style="position:absolute"><defs><clipPath id="iwanClip" clipPathUnits="objectBoundingBox"><path d="M0,1 L0,.44 C0,.27 .16,.17 .32,.115 C.40,.086 .46,.044 .5,0 C.54,.044 .60,.086 .68,.115 C.84,.17 1,.27 1,.44 L1,1 Z"/></clipPath></defs></svg>
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="shamsa shamsa-a">${SHAMSA()}</div>
  <div class="topbar">
    <div class="brandline"><div class="symbol">${symbolSvg}</div><div><div class="wordmark">PERSIANA</div><div class="sub">Persian Heritage · Atlas of Iran</div></div></div>
    <div class="topright"><div class="plate-no">Cover · Gate of the Atlas</div><div class="year">۲۰۲۶ · 2026</div></div>
  </div>
  <section class="left">
    <div class="kicker">A bilingual atlas of Iran</div>
    <h1>PERSIANA</h1>
    <div class="fa">میراث پارسی</div>
    <div class="rule"></div>
    <p class="lede">A museum-grade atlas of Iran's world heritage, its kings and its empires — built to be read slowly.</p>
    <div class="stats">
      <div class="stat"><b>10</b><span>UNESCO works</span></div>
      <div class="stat"><b>22</b><span>Kings</span></div>
      <div class="stat"><b>9</b><span>Empires</span></div>
      <div class="stat"><b>12</b><span>Theme families</span></div>
    </div>
  </section>
  <div class="meta"><b>Persian first</b> · English second · static by default · API when asked</div>
  <div class="iwan-wrap">
    <div class="iwan"></div>
    <div class="iwan-inner">
      <div class="iwan-shot"><img src="${image(shots.home)}" alt="PERSIANA home page, Persian edition"><div class="iwan-caption"><span><b>The front door</b> · /fa/</span><span>Real static export · 1440 × 900</span></div></div>
      <div class="iwan-body">
        <div class="kicker">The whole atlas, one frame</div>
        <h2>History, held in a quiet room.</h2>
        <p>Heritage, kings, empires, maps, timelines, galleries and essays — one Persian-first system, with a complete English edition.</p>
        <div class="iwan-tags"><span>10 works</span><span>31 royal records</span><span>1 verified essay</span><span>2 languages</span></div>
      </div>
    </div>
  </div>
  <nav class="index">
    <div class="index-title">Inside the atlas</div>
    ${[
      ['01', 'works', 'Heritage Atlas', 'اطلس میراث'],
      ['02', 'persepolis', 'Persepolis', 'تخت جمشید'],
      ['03', 'kings', 'Kings of Iran', 'پادشاهان ایران'],
      ['04', 'empires', 'Empires', 'حکومت‌ها'],
      ['05', 'explore', 'Explore', 'کاوش'],
      ['06', 'timeline', 'Timeline', 'گاه‌شمار'],
      ['07', 'gallery', 'Gallery', 'گالری'],
      ['08', 'design', 'Design System', 'سیستم طراحی'],
    ].map(([n, key, en, fa]) => `<div class="row"><div class="thumb" role="img" aria-label="${en}" style="background-image:url('${image(shots[key])}')"></div><div><div class="n">${n} / 08</div><div class="en">${en}</div><div class="fa">${fa}</div></div></div>`).join('')}
    <div class="index-foot">A Persian-first digital museum, rendered as a static atlas.<br><b>github.com/MFCAtash/PERSIANA</b></div>
  </nav>
  <footer class="footer"><span><b>MFC Atash</b> · author &amp; maintainer</span><span class="mid">github.com/MFCAtash/PERSIANA</span><span>MIT code · SIL OFL fonts</span></footer>
</main></body></html>`;

/* ------------------------------------------------------------------ */
/*  Fourteen plates                                                    */
/* ------------------------------------------------------------------ */

const POSTERS = [
  {
    no: '01', kind: 'plate', shot: 'works', accent: '#C9A45C', accent2: '#3DB4BA',
    kicker: 'Heritage Atlas · Index', title: 'Heritage of Iran', fa: 'میراث جهانی ایران',
    lede: 'Ten UNESCO World Heritage works, from Persepolis and Pasargadae to the Hyrcanian forests — each with its own gallery, map and source-aware fact file.',
    facts: [['10', 'UNESCO works'], ['2', 'languages'], ['109', 'gallery images']],
  },
  {
    no: '02', kind: 'feature', shot: 'persepolis', accent: '#D8B36A', accent2: '#C97A45',
    kicker: 'The Vertical Slice · Persepolis', title: 'Persepolis', fa: 'تخت جمشید',
    lede: 'The ceremonial capital of the Achaemenids: the Gate of All Nations, the Apadana reliefs and the stone stairways of a world empire.',
    facts: [['518 BC', 'construction begins'], ['114', 'UNESCO ID'], ['1979', 'inscribed']],
  },
  {
    no: '03', kind: 'plate', shot: 'kings', accent: '#E0C183', accent2: '#9A7438',
    kicker: 'Royal Archive · Kings', title: 'Kings of Iran', fa: 'پادشاهان ایران',
    lede: 'Twenty-two reigns across the Iranian plateau, with dynasty, reign span, a portrait cover and a fact file for every king.',
    facts: [['22', 'kings'], ['9', 'empires'], ['31', 'royal records']],
  },
  {
    no: '04', kind: 'plate', shot: 'empires', accent: '#72A4D4', accent2: '#C9A45C',
    kicker: 'Royal Archive · Empires', title: 'Empires & Governments', fa: 'حکومت‌های ایران',
    lede: 'Nine Iranian empires and dynasties linked to the kings who shaped them and the monuments that survive them.',
    facts: [['9', 'dynasties'], ['2,500', 'years'], ['22', 'kings']],
  },
  {
    no: '05', kind: 'plate', shot: 'explore', accent: '#3DB4BA', accent2: '#6F9BCB',
    kicker: 'The Map · Explore', title: 'Explore the Plateau', fa: 'کاوش فلات ایران',
    lede: 'An accessible map of Iran with keyboard-focusable pins, a parallel ordered list and caravan routes across the plateau.',
    facts: [['10', 'sites'], ['1', 'plateau'], ['PostGIS', 'ready']],
  },
  {
    no: '06', kind: 'plate', shot: 'timeline', accent: '#D2B374', accent2: '#AE8D48',
    kicker: 'Chronology · Timeline', title: 'A Timeline of Iran', fa: 'گاه‌شمار ایران',
    lede: 'A chronological reading of dynasties, reigns and monuments, designed to make three thousand years legible without flattening them.',
    facts: [['3,000', 'years'], ['31', 'records'], ['1', 'scroll']],
  },
  {
    no: '07', kind: 'plate', shot: 'gallery', accent: '#C9A45C', accent2: '#3DB4BA',
    kicker: 'Images · Gallery', title: 'The Image Gallery', fa: 'گالری تصاویر',
    lede: 'Art-directed galleries with captions, credits, filters and a keyboard-accessible lightbox — every image tied to its own work.',
    facts: [['109', 'images'], ['10', 'works'], ['0', 'external CDN']],
  },
  {
    no: '08', kind: 'plate', shot: 'journal', accent: '#D8C08A', accent2: '#6F9BCB',
    kicker: 'Editorial · Reading Room', title: 'The Reading Room', fa: 'اتاق خواندن',
    lede: 'Long-form essays with numbered sources, a table of contents, reading comfort and a clean print view — no autoplay, no noise.',
    facts: [['1', 'verified essay'], ['2', 'languages'], ['0', 'autoplay']],
  },
  {
    no: '09', kind: 'plate', shot: 'design', accent: '#6F9BCB', accent2: '#3DB4BA',
    kicker: 'Design · Ideas · Lab', title: 'The Design System', fa: 'سیستم طراحی',
    lede: 'Twelve Iranian art-and-architecture theme families, two modes and one token source compiled into CSS, Tailwind, TypeScript and Figma.',
    facts: [['12', 'families'], ['2', 'modes'], ['1', 'token source']],
  },
  {
    no: '10', kind: 'themes', index: 0, accent: '#C9A45C', accent2: '#3DB4BA',
    kicker: 'Theme Families · I / III', title: 'Stone, Tile & Sun', fa: 'سنگ، کاشی و آفتاب',
    lede: 'Four material worlds: Persepolis stone, Isfahan tile, Chogha Zanbil adobe and the green calm of Pasargadae.',
    families: ['persepolis-stone', 'naqsh-tile', 'chogha-adobe', 'pasargadae-green'],
  },
  {
    no: '11', kind: 'themes', index: 1, accent: '#C98B5B', accent2: '#86BEEA',
    kicker: 'Theme Families · II / III', title: 'Relief, Fire & Water', fa: 'سنگ‌نگاره، آتش و آب',
    lede: 'Four more worlds: Bisotun relief, Takht-e Soleyman fire, Armenian basalt and the mills of Shushtar.',
    families: ['bisotun-stone', 'takht-fire', 'armenian-basalt', 'shushtar-water'],
  },
  {
    no: '12', kind: 'themes', index: 2, accent: '#9CBF6B', accent2: '#C9A45C',
    kicker: 'Theme Families · III / III', title: 'Garden, Mist & Silver', fa: 'باغ، مه و نقره',
    lede: 'The last four worlds: Chahar Bagh, the Hyrcanian mist, Safavid Isfahan and the Sasanian silver court.',
    families: ['persian-garden', 'hyrcanian-mist', 'safavid-isfahani', 'sasanian-silver'],
  },
  {
    no: '13', kind: 'api', accent: '#5EC4C8', accent2: '#6F9BCB',
    kicker: 'The Other Half · API', title: 'FastAPI & PostGIS', fa: 'بک‌اند و API',
    lede: 'A read-only service over PostgreSQL + PostGIS with OpenAPI contracts, Alembic migrations and a file fallback that always works.',
  },
  {
    no: '14', kind: 'quality', accent: '#C9A45C', accent2: '#9CBF6B',
    kicker: 'The Gate Check · Quality', title: 'Quality Without Exceptions', fa: 'کیفیت، بدون استثنا',
    lede: 'Type-check, lint, 627 unit tests, 326 Playwright journeys, axe at three viewports and byte budgets on every build.',
  },
];

const THEME_NOTES = {
  'persepolis-stone': 'Stone, gold and the measured light of Persepolis.',
  'naqsh-tile': 'Turquoise tile, saffron and the geometry of Isfahan.',
  'chogha-adobe': 'Sun-baked adobe, ziggurat steps and warm earth.',
  'pasargadae-green': 'Garden green, limestone and the calm of Pasargadae.',
  'bisotun-stone': 'Relief, cliff and cloud on the Bisotun road.',
  'takht-fire': 'Fire, mirror and the high plateau of Takht-e Soleyman.',
  'armenian-basalt': 'Basalt, brick and the Armenian monastic ensembles.',
  'shushtar-water': 'Water, mill and the hydraulic system of Shushtar.',
  'persian-garden': 'Chahar Bagh: water channels, shade and fruit trees.',
  'hyrcanian-mist': 'Mist, moss and the ancient Hyrcanian forest.',
  'safavid-isfahani': 'Safavid blue, gold and the Meidan of Isfahan.',
  'sasanian-silver': 'Silver, pearl and the late antique court.',
};

const GLYPHS = {
  'persepolis-stone': `
    <path d="M88 94 C112 80 132 82 150 94 C168 82 188 80 212 94" opacity=".85"/>
    <path d="M112 104 C128 96 140 98 150 106 C160 98 172 96 188 104" opacity=".5"/>
    <circle cx="150" cy="92" r="12" opacity=".8"/>
    <path d="M126 136 H174 M132 144 H168" opacity=".8"/>
    <path d="M138 146 V224 M144 146 V224 M150 146 V224 M156 146 V224 M162 146 V224" opacity=".7"/>
    <path d="M132 146 C122 138 114 138 110 145 C116 146 121 151 124 157 M168 146 C178 138 186 138 190 145 C184 146 179 151 176 157" opacity=".55"/>
    <path d="M128 224 H172 M122 232 H178 M116 240 H184" opacity=".85"/>`,
  'naqsh-tile': `
    <rect x="106" y="106" width="88" height="88" opacity=".7"/>
    <rect x="106" y="106" width="88" height="88" transform="rotate(45 150 150)" opacity=".45"/>
    <circle cx="150" cy="150" r="45" opacity=".6"/>
    ${[0,45,90,135,180,225,270,315].map((d) => `<path d="M150 148 C142 128 142 112 150 94 C158 112 158 128 150 148Z" transform="rotate(${d} 150 150)" opacity=".6"/>`).join('')}
    <circle cx="150" cy="150" r="8" opacity=".9"/>
    <circle cx="150" cy="105" r="3" fill="currentColor" stroke="none" opacity=".7"/>
    <circle cx="195" cy="150" r="3" fill="currentColor" stroke="none" opacity=".7"/>
    <circle cx="150" cy="195" r="3" fill="currentColor" stroke="none" opacity=".7"/>
    <circle cx="105" cy="150" r="3" fill="currentColor" stroke="none" opacity=".7"/>`,
  'chogha-adobe': `
    <circle cx="150" cy="92" r="25" opacity=".55"/>
    <path d="M150 58 V46 M126 68 L118 58 M174 68 L182 58 M126 92 H114 M174 92 H186" opacity=".42"/>
    <path d="M150 136 H180 V160 H202 V184 H224 V216 H76 V184 H98 V160 H120 V136Z" opacity=".85"/>
    <path d="M150 136 V216 M136 136 V216 M164 136 V216 M98 184 V216 M202 184 V216" opacity=".28"/>
    <path d="M148 136 L148 144 L155 152 L155 160 L162 168 L162 176 L169 184 L169 192 L176 200 L176 208 L183 216" opacity=".48"/>
    <path d="M76 216 H224 M68 226 H232" opacity=".55"/>`,
  'pasargadae-green': `
    <path d="M70 226 L104 184 L128 208 L150 168 L172 208 L196 184 L230 226" opacity=".32"/>
    <path d="M124 150 H176 M128 158 H172 M120 150 V174 M180 150 V174 M120 174 H180" opacity=".7"/>
    <path d="M136 150 V174 M150 150 V174 M164 150 V174" opacity=".42"/>
    <path d="M150 226 V178" opacity=".75"/>
    <path d="M104 226 C94 192 98 164 112 144 C126 164 132 192 120 226Z" opacity=".58"/>
    <path d="M196 226 C186 192 190 164 204 144 C218 164 224 192 212 226Z" opacity=".58"/>
    <path d="M74 226 H226" opacity=".55"/>`,
  'bisotun-stone': `
    <path d="M88 96 C88 84 96 78 106 82 C112 70 128 70 134 82 C144 78 152 86 150 96 C162 98 166 110 156 116 H96 C84 116 80 100 88 96Z" opacity=".4"/>
    <path d="M68 226 L104 156 L126 178 L150 112 L176 176 L198 152 L232 226Z" opacity=".65"/>
    <path d="M150 112 V226 M104 156 L112 226 M198 152 L190 226" opacity=".2"/>
    <rect x="124" y="174" width="56" height="40" opacity=".78"/>
    <path d="M124 186 H180 M124 202 H180" opacity=".35"/>
    <circle cx="138" cy="194" r="3" opacity=".8"/>
    <path d="M138 197 V210 M132 203 H144 M138 210 L134 218 M138 210 L142 218" opacity=".65"/>
    <path d="M152 188 H172 M152 193 H172 M152 198 H164 M86 226 Q96 220 106 226 T126 226 T146 226 M164 226 Q174 220 184 226 T204 226 T224 226" opacity=".4"/>`,
  'takht-fire': `
    <circle cx="150" cy="142" r="68" opacity=".22"/>
    <circle cx="150" cy="142" r="58" opacity=".32"/>
    <circle cx="150" cy="142" r="44" opacity=".5"/>
    <path d="M150 96 C140 112 140 124 150 136 C160 124 160 112 150 96Z" opacity=".9"/>
    <path d="M136 136 C124 120 122 106 128 96 C130 110 138 118 144 134Z M164 136 C176 120 178 106 172 96 C170 110 162 118 156 134Z" opacity=".52"/>
    <path d="M128 154 H172 L164 166 H136Z" opacity=".8"/>
    <path d="M140 166 H160 V206 H140Z" opacity=".65"/>
    <path d="M150 172 V202" opacity=".3"/>
    <path d="M122 206 H178 M114 216 H186 M106 226 H194" opacity=".8"/>`,
  'armenian-basalt': `
    <path d="M150 86 L184 144 H116Z" opacity=".8"/>
    <path d="M150 86 V144 M150 86 L132 144 M150 86 L168 144" opacity=".28"/>
    <path d="M116 144 H184 V168 H116Z" opacity=".65"/>
    <path d="M128 144 V168 M150 144 V168 M172 144 V168" opacity=".34"/>
    <path d="M108 226 V178 C108 164 124 164 124 178 V226 M176 226 V178 C176 164 192 164 192 178 V226" opacity=".48"/>
    <path d="M132 226 V188 C132 166 150 154 150 154 C150 154 168 166 168 188 V226" opacity=".8"/>
    <path d="M150 154 V226 M140 184 H160 V200 H140Z" opacity=".42"/>
    <path d="M104 226 H196 M96 236 H204" opacity=".6"/>`,
  'shushtar-water': `
    <circle cx="150" cy="148" r="52" opacity=".8"/>
    <circle cx="150" cy="148" r="38" opacity=".3"/>
    <circle cx="150" cy="148" r="8" opacity=".8"/>
    <path d="M150 96 V200 M98 148 H202 M113 111 L187 185 M187 111 L113 185" opacity=".38"/>
    <path d="M150 84 V96 M150 200 V212 M86 148 H98 M202 148 H214 M102 100 L113 111 M187 185 L198 196 M198 100 L187 111 M113 185 L102 196" opacity=".45"/>
    <path d="M104 226 V208 C104 194 124 194 124 208 V226 M132 226 V208 C132 194 152 194 152 208 V226 M160 226 V208 C160 194 180 194 180 208 V226" opacity=".55"/>
    <path d="M72 236 Q86 228 100 236 T128 236 T156 236 T184 236 T212 236 T240 236" opacity=".55"/>`,
  'persian-garden': `
    <rect x="102" y="102" width="96" height="96" opacity=".7"/>
    <rect x="110" y="110" width="80" height="80" opacity=".3"/>
    <rect x="146" y="102" width="8" height="96" opacity=".25"/>
    <rect x="102" y="146" width="96" height="8" opacity=".25"/>
    <path d="M150 102 V198 M102 150 H198" opacity=".52"/>
    <rect x="136" y="136" width="28" height="28" opacity=".85"/>
    <circle cx="150" cy="150" r="7" opacity=".8"/>
    <path d="M118 138 C114 126 116 114 122 108 C128 114 130 126 126 138Z M182 138 C178 126 180 114 186 108 C192 114 194 126 190 138Z M118 186 C114 174 116 162 122 156 C128 162 130 174 126 186Z M182 186 C178 174 180 162 186 156 C192 162 194 174 190 186Z" opacity=".55"/>
    <circle cx="102" cy="102" r="5" opacity=".65"/><circle cx="198" cy="102" r="5" opacity=".65"/><circle cx="102" cy="198" r="5" opacity=".65"/><circle cx="198" cy="198" r="5" opacity=".65"/>`,
  'hyrcanian-mist': `
    <path d="M76 106 H224 M90 122 H210" opacity=".22"/>
    <path d="M74 204 C106 174 132 184 150 166 C172 182 200 174 226 194" opacity=".38"/>
    <path d="M74 216 C108 192 136 202 154 186 C176 198 202 192 226 206" opacity=".26"/>
    <path d="M112 226 V174 M112 194 L102 182 M112 186 L122 174" opacity=".66"/>
    <circle cx="112" cy="158" r="28" opacity=".42"/><circle cx="102" cy="174" r="18" opacity=".28"/><circle cx="124" cy="172" r="19" opacity=".28"/>
    <path d="M150 226 V154 M150 180 L138 166 M150 174 L162 158" opacity=".7"/>
    <circle cx="150" cy="132" r="34" opacity=".46"/><circle cx="136" cy="150" r="21" opacity=".3"/><circle cx="164" cy="148" r="22" opacity=".3"/>
    <path d="M190 226 V182 M190 200 L180 188 M190 192 L200 180" opacity=".62"/>
    <circle cx="190" cy="166" r="24" opacity=".38"/>
    <path d="M80 228 H220" opacity=".22"/>`,
  'safavid-isfahani': `
    <path d="M150 86 C128 108 116 136 116 164 C116 182 130 192 150 192 C170 192 184 182 184 164 C184 136 172 108 150 86Z" opacity=".82"/>
    <path d="M150 86 V192" opacity=".24"/>
    <path d="M132 140 C144 152 156 152 168 140 M124 160 C140 174 160 174 176 160" opacity=".3"/>
    <path d="M150 86 V74 M150 78 C146 74 146 68 150 64 C154 68 154 74 150 78" opacity=".8"/>
    <path d="M116 192 H184 V208 H116Z" opacity=".62"/>
    <path d="M126 192 V208 M138 192 V208 M162 192 V208 M174 192 V208" opacity=".3"/>
    <path d="M84 226 V150 M78 150 H90 M82 142 H86 M84 142 V130 M216 226 V150 M210 150 H222 M214 142 H218 M216 142 V130" opacity=".58"/>
    <path d="M104 226 V202 C104 184 126 174 150 154 C174 174 196 184 196 202 V226" opacity=".62"/>
    <path d="M120 226 V212 C120 200 134 194 150 178 C166 194 180 200 180 212 V226" opacity=".3"/>
    <path d="M108 226 H192" opacity=".6"/>`,
  'sasanian-silver': `
    <circle cx="150" cy="150" r="72" opacity=".55"/>
    ${Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return `<circle cx="${(150 + Math.cos(a) * 64).toFixed(1)}" cy="${(150 + Math.sin(a) * 64).toFixed(1)}" r="2.4" fill="currentColor" stroke="none" opacity=".65"/>`;
    }).join('')}
    <circle cx="150" cy="150" r="50" opacity=".38"/>
    <path d="M132 172 H168 V182 H132Z" opacity=".8"/>
    <path d="M150 170 C136 158 132 144 136 132 C140 144 150 150 150 150 C150 150 160 144 164 132 C168 144 164 158 150 170Z" opacity=".75"/>
    <circle cx="150" cy="118" r="9" opacity=".78"/>
    <path d="M132 160 C112 152 96 150 80 152 C96 158 114 166 130 172Z M168 160 C188 152 204 150 220 152 C204 158 186 166 170 172Z" opacity=".6"/>
    <path d="M132 182 C120 194 114 204 110 216 M168 182 C180 194 186 204 190 216" opacity=".38"/>`,
};

const POSTER_CSS = `${BASE_CSS}
  .poster{width:1440px;height:1920px;--accent:#C9A45C;--accent2:#3DB4BA}
  .head{position:absolute;left:100px;right:100px;top:76px;display:flex;align-items:center;justify-content:space-between;z-index:6}
  .head .brandline{gap:17px}
  .head .symbol{width:76px;height:76px;filter:drop-shadow(0 0 18px rgba(201,164,92,.24))}
  .head .wordmark{font-size:25px;letter-spacing:.36em}
  .head .brandline .sub{font-family:'Garamond',serif;font-style:italic;font-size:11px;letter-spacing:.19em;text-transform:uppercase;color:var(--muted);margin-top:3px}
  .head .plate-no{font-size:13px;color:var(--accent)}
  .head .plate-no b{display:block;font-family:'Cormorant',serif;font-style:normal;font-size:22px;letter-spacing:.10em;color:var(--ink);font-weight:600;margin-top:5px}
  .ghost{position:absolute;right:56px;top:128px;font-family:'Cormorant',serif;font-weight:600;font-size:420px;line-height:.8;letter-spacing:-.04em;color:transparent;-webkit-text-stroke:1px rgba(201,164,92,.16);z-index:1;pointer-events:none}
  .eyebrow{position:absolute;left:100px;right:100px;top:238px;z-index:5}
  .eyebrow .kicker{font-size:16px}
  .shot-frame{position:absolute;left:100px;right:100px;top:300px;height:800px;padding:12px;border:1px solid rgba(201,164,92,.55);background:linear-gradient(160deg,rgba(201,164,92,.14),rgba(8,18,30,.62));box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 0 0 1px rgba(235,217,174,.08);z-index:3}
  .shot-frame::before{content:'';position:absolute;inset:5px;border:1px solid rgba(201,164,92,.18);pointer-events:none;z-index:4}
  .shot{position:relative;width:100%;height:100%;overflow:hidden;background:#08111B}
  .shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center;filter:saturate(.92) contrast(1.03)}
  .shot::after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,18,30,.04) 60%,rgba(8,18,30,.38) 100%);pointer-events:none}
  .shot-meta{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:0 17px 13px;font-family:'Garamond',serif;font-style:italic;font-size:12px;letter-spacing:.14em;color:rgba(245,240,228,.82);z-index:4}
  .content{position:absolute;left:100px;right:100px;top:1150px;z-index:5}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:108px;line-height:.94;letter-spacing:-.005em;color:var(--ink);max-width:1200px}
  .title-fa{font-size:56px;margin-top:12px;max-width:1180px}
  .content .rule{width:100%;margin:29px 0 23px}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:28px;line-height:1.52;color:var(--ink-soft);max-width:1120px}
  .facts{display:flex;gap:70px;margin-top:34px;flex-wrap:wrap}
  .fact b{display:block;font-family:'Cormorant',serif;font-weight:600;font-size:42px;line-height:1;color:var(--champagne);letter-spacing:.01em}
  .fact span{display:block;font-family:'Garamond',serif;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-top:8px}
  .route-line{display:flex;gap:30px;align-items:center;margin-top:32px;padding-top:17px;border-top:1px solid rgba(201,164,92,.20);font-family:'Garamond',serif;font-size:13px;letter-spacing:.15em;text-transform:uppercase;color:rgba(167,157,142,.78)}
  .route-line b{font-weight:400;color:var(--accent)}
  .route-line .rt{margin-left:auto;font-style:italic;letter-spacing:.05em;text-transform:none;font-size:15px;color:rgba(235,217,174,.72)}
  .foot{position:absolute;left:100px;right:100px;bottom:72px;display:flex;align-items:center;justify-content:space-between;font-family:'Garamond',serif;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(167,157,142,.80);z-index:6}
  .foot b{font-weight:400;color:var(--gold)}
  .foot .mid{color:rgba(235,217,174,.78)}
  .deco-star{width:520px;height:520px;right:-60px;bottom:120px;opacity:.15}
  .accent-mark{position:absolute;left:100px;top:184px;width:72px;height:1px;background:linear-gradient(90deg,var(--accent),transparent);z-index:5}
`;

const head = (p) => `<header class="head"><div class="brandline"><div class="symbol">${symbolSvg}</div><div><div class="wordmark">PERSIANA</div><div class="sub">Heritage of Iran · Atlas</div></div></div><div class="plate-no">Plate ${p.no} / 14<b>${esc(p.kicker)}</b></div></header>`;
const foot = () => `<footer class="foot"><span><b>PERSIANA</b> · A bilingual atlas of Iran</span><span class="mid">MFC Atash · github.com/MFCAtash/PERSIANA</span><span>${`Static export · 2026`}</span></footer>`;

const platePoster = (p, shots) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${POSTER_CSS}
  .poster{--accent:${p.accent};--accent2:${p.accent2}}
</style></head><body><main class="canvas poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="shamsa deco-star">${SHAMSA()}</div>
  <div class="ghost">${p.no}</div>
  ${head(p)}
  <div class="accent-mark"></div>
  <div class="eyebrow"><div class="kicker">${esc(p.kicker)}</div></div>
  <div class="shot-frame"><div class="shot"><img src="${image(shots[p.shot])}" alt="PERSIANA — ${esc(p.title)}"><div class="shot-meta"><span>Live interface · Persian edition</span><span>Static export · 1440 × 900</span></div></div></div>
  <section class="content">
    <h1>${esc(p.title)}</h1>
    <div class="fa title-fa">${esc(p.fa)}</div>
    <div class="rule"></div>
    <p class="lede">${esc(p.lede)}</p>
    <div class="facts">${p.facts.map(([n, label]) => `<div class="fact"><b>${esc(n)}</b><span>${esc(label)}</span></div>`).join('')}</div>
    <div class="route-line"><span><b>Route</b> ${esc(SHOT_ROUTES[p.shot].route)}</span><span><b>Locale</b> fa · en</span><span><b>Render</b> static</span><span class="rt">${esc(SHOT_ROUTES[p.shot].label)}</span></div>
  </section>
  ${foot()}
</main></body></html>`;

const featurePoster = (p, shots) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${POSTER_CSS}
  .poster{--accent:${p.accent};--accent2:${p.accent2}}
  .feature{position:absolute;left:70px;right:70px;top:70px;height:1010px;overflow:hidden;border:1px solid rgba(201,164,92,.55);background:#08111B;box-shadow:0 34px 90px rgba(0,0,0,.5);z-index:2}
  .feature img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center;filter:saturate(.94) contrast(1.04)}
  .feature::after{content:'';position:absolute;inset:0;background:
    linear-gradient(to bottom,#07111D 0%,#07111D 15%,rgba(7,13,21,.62) 21%,transparent 29%,transparent 52%,rgba(7,13,21,.55) 61%,rgba(7,13,21,.95) 68%,#07111D 76%,#07111D 100%),
    linear-gradient(90deg,rgba(7,13,21,.42),transparent 40%)}
  .head{position:absolute;z-index:7}
  .head .plate-no b{color:var(--champagne)}
  .feature-title{position:absolute;left:100px;right:100px;top:742px;z-index:6}
  .feature-title .kicker{font-size:15px;color:var(--accent)}
  .feature-title h1{font-size:132px;line-height:.86;margin-top:8px;text-shadow:0 8px 38px rgba(0,0,0,.45)}
  .feature-title .fa{font-size:58px;margin-top:8px}
  .content{top:1110px}
  .content h1{display:none}
  .content .title-fa{display:none}
  .content .rule{margin-top:0}
  .content .lede{font-size:29px}
  .facts{margin-top:31px}
  .ghost{top:615px;right:64px;font-size:440px;opacity:.9}
  .corner{z-index:9}
</style></head><body><main class="canvas poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="shamsa deco-star" style="right:-80px;bottom:-40px;width:720px;height:720px;opacity:.12">${SHAMSA()}</div>
  <div class="ghost">${p.no}</div>
  <div class="feature"><img src="${image(shots[p.shot])}" alt="PERSIANA — ${esc(p.title)}"></div>
  ${head(p)}
  <div class="feature-title"><div class="kicker">${esc(p.kicker)}</div><h1>${esc(p.title)}</h1><div class="fa">${esc(p.fa)}</div></div>
  <section class="content">
    <div class="rule"></div>
    <p class="lede">${esc(p.lede)}</p>
    <div class="facts">${p.facts.map(([n, label]) => `<div class="fact"><b>${esc(n)}</b><span>${esc(label)}</span></div>`).join('')}</div>
    <div class="route-line"><span><b>Route</b> ${esc(SHOT_ROUTES[p.shot].route)}</span><span><b>Locale</b> fa · en</span><span><b>Render</b> static</span><span class="rt">${esc(SHOT_ROUTES[p.shot].label)}</span></div>
  </section>
  ${foot()}
</main></body></html>`;

const familyById = (id) => familySource.families.find((family) => family.id === id);

const themesPoster = (p) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${POSTER_CSS}
  .poster{--accent:${p.accent};--accent2:${p.accent2}}
  .theme-head{position:absolute;left:100px;right:100px;top:228px;z-index:5;display:grid;grid-template-columns:1fr 480px;gap:54px;align-items:end}
  .theme-head h1{font-size:84px;line-height:.94}
  .theme-head .fa{font-size:45px;margin-top:9px}
  .theme-head .lede{font-size:23px;line-height:1.5;max-width:455px;margin-bottom:5px}
  .theme-grid{position:absolute;left:100px;right:100px;top:525px;display:grid;grid-template-columns:1fr 1fr;gap:23px;z-index:4}
  .family{position:relative;height:592px;overflow:hidden;border:1px solid color-mix(in srgb,var(--fa-accent) 48%,transparent);box-shadow:0 18px 55px rgba(0,0,0,.32),inset 0 0 0 1px rgba(245,240,228,.04)}
  .family::after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,transparent 42%,rgba(7,13,21,.84) 100%);pointer-events:none}
  .family .ornament{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:590px;height:340px;color:var(--fa-accent);opacity:.86}
  .family .ornament svg{width:100%;height:100%;display:block}
  .family .num{position:absolute;top:24px;right:27px;font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.2em;color:color-mix(in srgb,var(--fa-accent) 85%,white);z-index:2}
  .family .body{position:absolute;left:30px;right:30px;bottom:25px;z-index:2}
  .family h3{font-family:'Cormorant',serif;font-size:39px;font-weight:600;line-height:.98;color:var(--fa-ink)}
  .family .fa{font-size:29px;line-height:1.25;margin-top:5px;color:var(--fa-accent)}
  .family p{font-family:'Garamond',serif;font-style:italic;font-size:16px;line-height:1.4;color:color-mix(in srgb,var(--fa-ink) 78%,transparent);margin-top:8px}
  .swatches{display:flex;gap:7px;margin-top:12px;align-items:center}
  .sw{width:22px;height:22px;border:1px solid rgba(245,240,228,.24);box-shadow:0 3px 8px rgba(0,0,0,.25)}
  .swatches span{margin-left:auto;font-family:'Garamond',serif;font-size:10px;letter-spacing:.13em;color:color-mix(in srgb,var(--fa-ink) 55%,transparent)}
  .foot{position:absolute;left:100px;right:100px;bottom:72px;display:flex;align-items:center;justify-content:space-between;font-family:'Garamond',serif;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(167,157,142,.8);z-index:6}
  .foot b{font-weight:400;color:var(--gold)}
  .foot .mid{color:rgba(235,217,174,.78)}
</style></head><body><main class="canvas poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="ghost">${p.no}</div>
  ${head(p)}
  <div class="accent-mark"></div>
  <section class="theme-head"><div><div class="kicker">${esc(p.kicker)}</div><h1>${esc(p.title)}</h1><div class="fa">${esc(p.fa)}</div></div><p class="lede">${esc(p.lede)}</p></section>
  <div class="theme-grid">
    ${p.families.map((id, i) => {
      const family = familyById(id);
      const c = family.modes.cinematic;
      return `<article class="family" style="--fa-accent:${c.accent};--fa-ink:${c.ink};background:
        radial-gradient(circle at 50% 25%,color-mix(in srgb,${c.accent} 25%,transparent) 0%,transparent 58%),
        radial-gradient(circle at 12% 105%,color-mix(in srgb,${c.secondary} 18%,transparent) 0%,transparent 48%),
        linear-gradient(158deg,${c.canvas} 0%,${c.surface} 58%,${c.canvas} 100%)">
        <div class="num">${String(p.index * 4 + i + 1).padStart(2, '0')} / 12</div>
        <div class="ornament"><svg viewBox="0 0 300 300" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="150" cy="150" r="122" opacity=".18"/><circle cx="150" cy="150" r="108" opacity=".11" stroke-dasharray="2 7"/>${GLYPHS[id] ?? ''}</svg></div>
        <div class="body"><h3>${esc(family.en)}</h3><div class="fa">${esc(family.fa)}</div><p>${esc(THEME_NOTES[id] ?? 'A palette drawn from the Iranian plateau.')}</p><div class="swatches">${[c.accent, c.secondary, c.tertiary, c.surface].map((h) => `<i class="sw" style="background:${h}"></i>`).join('')}<span>${c.accent.toUpperCase()}</span></div></div>
      </article>`;
    }).join('')}
  </div>
  ${foot()}
</main></body></html>`;

const apiPoster = (p) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${POSTER_CSS}
  .poster{--accent:${p.accent};--accent2:${p.accent2}}
  .api-head{position:absolute;left:100px;right:100px;top:235px;z-index:5;display:grid;grid-template-columns:1fr 460px;gap:48px;align-items:end}
  .api-head h1{font-size:94px;line-height:.92}
  .api-head .fa{font-size:47px;margin-top:10px}
  .api-head .lede{font-size:22px;line-height:1.5;max-width:440px;margin-bottom:4px}
  .api-body{position:absolute;left:100px;right:100px;top:520px;height:980px;z-index:4;display:grid;grid-template-columns:1.5fr 1fr;gap:23px}
  .code-card,.stack-card{border:1px solid rgba(201,164,92,.42);background:rgba(8,18,30,.72);box-shadow:0 24px 65px rgba(0,0,0,.38),inset 0 0 0 1px rgba(245,240,228,.04);overflow:hidden}
  .code-bar{height:42px;display:flex;align-items:center;gap:7px;padding:0 16px;border-bottom:1px solid rgba(201,164,92,.22);background:linear-gradient(180deg,rgba(28,38,50,.92),rgba(13,22,32,.94))}
  .code-bar .path{margin-left:12px;font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.06em;color:var(--muted)}
  .code{font-family:Consolas,'Courier New',monospace;font-size:20px;line-height:1.75;color:#CFC7B8;padding:35px 32px;direction:ltr;text-align:left}
  .code .c{color:#7E8B97}.code .g{color:#E8D5A6}.code .t{color:#7ED0D2}.code .k{color:#C6A8E8}.code .s{color:#B8D18B}
  .route-block{border-top:1px solid rgba(201,164,92,.18);border-bottom:1px solid rgba(201,164,92,.18);padding:22px 0;margin:10px 0}
  .route-line{display:flex;justify-content:space-between;gap:20px;font-family:Consolas,'Courier New',monospace;font-size:17px;color:#D7CFC1;padding:6px 0}
  .route-line b{color:var(--accent);font-weight:400}
  .stack-card{padding:27px 26px;display:flex;flex-direction:column;gap:13px;background:linear-gradient(160deg,rgba(20,43,56,.7),rgba(8,18,30,.82))}
  .stack-card .kicker{font-size:12px;letter-spacing:.21em}
  .node{position:relative;border:1px solid rgba(201,164,92,.25);padding:18px 17px 16px;background:rgba(8,18,30,.54)}
  .node::after{content:'';position:absolute;left:50%;bottom:-14px;width:1px;height:14px;background:rgba(94,196,200,.6)}
  .node:last-of-type::after{display:none}
  .node .n{font-family:'Garamond',serif;font-style:italic;font-size:11px;letter-spacing:.19em;text-transform:uppercase;color:var(--accent)}
  .node h4{font-family:'Cormorant',serif;font-size:25px;font-weight:600;line-height:1;color:var(--ink);margin-top:7px}
  .node p{font-family:'Garamond',serif;font-size:15px;line-height:1.4;color:var(--muted);margin-top:4px}
  .sig{margin-top:auto;padding-top:17px;border-top:1px solid rgba(201,164,92,.23);font-family:'Garamond',serif;font-style:italic;font-size:15px;line-height:1.45;color:rgba(235,217,174,.8)}
  .api-facts{position:absolute;left:100px;right:100px;top:1560px;display:flex;gap:70px;z-index:4}
  .fact b{font-size:45px}
  .note{position:absolute;left:100px;right:100px;top:1670px;font-family:'Garamond',serif;font-style:italic;font-size:16px;letter-spacing:.02em;color:var(--muted);z-index:4}
</style></head><body><main class="canvas poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="shamsa deco-star" style="right:-130px;bottom:-60px;width:760px;height:760px;opacity:.12">${SHAMSA()}</div>
  <div class="ghost">${p.no}</div>
  ${head(p)}
  <div class="accent-mark"></div>
  <section class="api-head"><div><div class="kicker">${esc(p.kicker)}</div><h1>${esc(p.title)}</h1><div class="fa">${esc(p.fa)}</div></div><p class="lede">${esc(p.lede)}</p></section>
  <div class="api-body">
    <div class="code-card">
      <div class="code-bar"><i class="browser-dots"><i></i><i></i><i></i></i><span class="path">persiana / contract / read-only</span></div>
      <div class="code">
        <div><span class="g">GET</span> <span class="t">/api/v1/heritage</span> <span class="c">?cursor=…</span></div>
        <div><span class="c">Accept:</span> application/json</div>
        <div style="height:19px"></div>
        <div><span class="g">200 OK</span> <span class="c">· 34 ms</span></div>
        <div>{</div>
        <div>&nbsp;&nbsp;<span class="k">"items"</span>: [ <span class="c">…</span> ],</div>
        <div>&nbsp;&nbsp;<span class="k">"pagination"</span>: {</div>
        <div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="k">"next_cursor"</span>: <span class="s">"eyJvZmZzZXQiOjEyfQ"</span></div>
        <div>&nbsp;&nbsp;},</div>
        <div>&nbsp;&nbsp;<span class="k">"total"</span>: <span class="s">10</span></div>
        <div>}</div>
        <div class="route-block">
          <div class="route-line"><b>GET</b><span>/api/v1/heritage/{slug}</span></div>
          <div class="route-line"><b>GET</b><span>/api/v1/map/sites</span></div>
          <div class="route-line"><b>GET</b><span>/api/v1/search?q=…</span></div>
          <div class="route-line"><b>GET</b><span>/api/v1/nearby?lat=…</span></div>
          <div class="route-line"><b>GET</b><span>/api/v1/articles</span></div>
          <div class="route-line"><b>GET</b><span>/health/ready</span></div>
        </div>
        <div style="font-family:'Garamond',serif;font-style:italic;font-size:18px;line-height:1.4;color:#A79D8E">The frontend falls back to the static index when the API is down.</div>
        <div style="margin-top:23px;padding-top:17px;border-top:1px solid rgba(201,164,92,.18);font-family:'Garamond',serif;font-size:14px;letter-spacing:.11em;text-transform:uppercase;color:#8E8678">ETag / 304 · CORS allow-list · request IDs · fixed-window rate limit</div>
      </div>
    </div>
    <aside class="stack-card">
      <div class="kicker">The stack, in order</div>
      <div class="node"><div class="n">01 · Delivery</div><h4>Next.js static export</h4><p>169 pre-rendered pages · progressive islands</p></div>
      <div class="node"><div class="n">02 · Contract</div><h4>FastAPI + OpenAPI</h4><p>16 read-only routes · request IDs · rate limit</p></div>
      <div class="node"><div class="n">03 · Data</div><h4>PostgreSQL + PostGIS</h4><p>15 tables · Alembic · PostGIS nearby</p></div>
      <div class="node"><div class="n">04 · Fallback</div><h4>FileRepository</h4><p>content/ index · always available · no database required</p></div>
      <div class="sig">One API. Two repositories. A file fallback that always answers.</div>
    </aside>
  </div>
  <div class="api-facts"><div class="fact"><b>16</b><span>API routes</span></div><div class="fact"><b>15</b><span>database tables</span></div><div class="fact"><b>2</b><span>repository backends</span></div><div class="fact"><b>1</b><span>static fallback</span></div></div>
  <div class="note">Optional live mode: search, map and facts can run on the API; the static atlas remains the source of truth.</div>
  ${foot()}
</main></body></html>`;

const qualityPoster = (p) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${FONTS}${POSTER_CSS}
  .poster{--accent:${p.accent};--accent2:${p.accent2}}
  .quality-head{position:absolute;left:100px;right:100px;top:232px;z-index:5;display:grid;grid-template-columns:1fr 470px;gap:50px;align-items:end}
  .quality-head h1{font-size:84px;line-height:.93}
  .quality-head .fa{font-size:46px;margin-top:9px}
  .quality-head .lede{font-size:22px;line-height:1.5;max-width:455px;margin-bottom:4px}
  .quality-grid{position:absolute;left:100px;right:100px;top:525px;display:grid;grid-template-columns:1fr 1fr;gap:23px;z-index:4}
  .qcard{position:relative;height:432px;border:1px solid rgba(201,164,92,.34);background:
    radial-gradient(circle at 85% 18%,rgba(201,164,92,.12),transparent 48%),
    linear-gradient(150deg,rgba(17,39,54,.75),rgba(7,15,24,.84));padding:38px 42px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.3),inset 0 0 0 1px rgba(245,240,228,.035)}
  .qcard::after{content:'';position:absolute;right:-60px;bottom:-70px;width:260px;height:260px;border:1px solid rgba(201,164,92,.16);border-radius:50%;box-shadow:0 0 0 24px rgba(201,164,92,.025),0 0 0 48px rgba(201,164,92,.018)}
  .qcard .k{font-family:'Garamond',serif;font-style:italic;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}
  .qcard b{display:block;font-family:'Cormorant',serif;font-weight:600;font-size:148px;line-height:.86;letter-spacing:-.03em;color:var(--champagne);margin-top:17px}
  .qcard h3{font-family:'Cormorant',serif;font-size:35px;font-weight:600;color:var(--ink);margin-top:9px}
  .qcard p{font-family:'Garamond',serif;font-style:italic;font-size:18px;line-height:1.45;color:var(--muted);margin-top:7px;max-width:430px}
  .aa{position:absolute;right:36px;top:36px;width:102px;height:102px;border:1px solid rgba(201,164,92,.50);border-radius:50%;display:grid;place-items:center;font-family:'Cormorant',serif;font-size:40px;color:var(--champagne);box-shadow:0 0 0 8px rgba(201,164,92,.04)}
  .quality-note{position:absolute;left:100px;right:100px;top:1500px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(201,164,92,.25);padding-top:22px;z-index:4}
  .quality-note p{font-family:'Garamond',serif;font-style:italic;font-size:17px;line-height:1.5;color:var(--muted);max-width:760px}
  .quality-note span{font-family:'Garamond',serif;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}
  .chain{position:absolute;left:100px;right:100px;top:1630px;display:flex;align-items:center;justify-content:space-between;z-index:4}
  .chain::before{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:linear-gradient(90deg,rgba(201,164,92,.12),rgba(201,164,92,.42),rgba(201,164,92,.12))}
  .chain span{position:relative;padding:8px 17px;border:1px solid rgba(201,164,92,.32);background:#0A1622;font-family:'Garamond',serif;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--champagne)}
</style></head><body><main class="canvas poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="shamsa deco-star" style="left:-130px;bottom:130px;width:700px;height:700px;opacity:.11">${SHAMSA()}</div>
  <div class="ghost">${p.no}</div>
  ${head(p)}
  <div class="accent-mark"></div>
  <section class="quality-head"><div><div class="kicker">${esc(p.kicker)}</div><h1>${esc(p.title)}</h1><div class="fa">${esc(p.fa)}</div></div><p class="lede">${esc(p.lede)}</p></section>
  <div class="quality-grid">
    <article class="qcard"><div class="k">Test surface</div><b>627</b><h3>unit &amp; integration tests</h3><p>One ratcheting suite across the web app, UI package and content engine.</p></article>
    <article class="qcard"><div class="aa">AA</div><div class="k">Real journeys</div><b>326</b><h3>Playwright tests passed</h3><p>Keyboard paths, lightbox, search, map, reading tools and every critical route.</p></article>
    <article class="qcard"><div class="k">Accessibility</div><b>504</b><h3>axe checks</h3><p>Every page at three viewports, with focus, contrast and reduced-motion checks.</p></article>
    <article class="qcard"><div class="k">The number that matters</div><b>0</b><h3>axe violations</h3><p>WCAG 2.2 AA treated as a build gate, not a launch-week cleanup.</p></article>
  </div>
  <div class="quality-note"><p>Measured in the local verification chain before the final commit. The hosted CI run is the next gate — and the repository reports it honestly.</p><span>the verification chain</span></div>
  <div class="chain"><span>Typecheck</span><span>Lint</span><span>627 unit</span><span>326 E2E</span><span>504 axe</span><span>Byte budgets</span></div>
  ${foot()}
</main></body></html>`;

/* ------------------------------------------------------------------ */
/*  Capture the real static export                                     */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

function startServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      let file = join(exportDir, url);
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) file = join(exportDir, url, 'index.html');
      if (!existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

const usedShots = new Set(['home']);
if (wants('cover')) {
  for (const key of ['works', 'persepolis', 'kings', 'empires', 'explore', 'timeline', 'gallery', 'design']) usedShots.add(key);
}
for (const p of POSTERS) if (wants(p.no) && p.shot) usedShots.add(p.shot);

await mkdir(coversDir, { recursive: true });
await mkdir(tmp, { recursive: true });

const server = await startServer();
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const shots = {};

try {
  const shotPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, bypassCSP: true });
  await shotPage.emulateMedia({ reducedMotion: 'reduce' });
  await shotPage.addInitScript(() => { try { localStorage.clear(); } catch {} });

  for (const key of usedShots) {
    const spec = SHOT_ROUTES[key];
    if (!spec) throw new Error(`unknown screenshot key: ${key}`);
    await shotPage.goto(`${base}/${spec.path}`, { waitUntil: 'load', timeout: 30000 });
    await shotPage.evaluate(() => document.fonts.ready);
    await shotPage.waitForTimeout(1000);
    if (spec.scroll) {
      await shotPage.evaluate((y) => window.scrollTo(0, y), spec.scroll);
      await shotPage.waitForTimeout(650);
    }
    const file = join(tmp, `${key}.jpg`);
    await shotPage.screenshot({ path: file, type: 'jpeg', quality: 93, animations: 'disabled' });
    shots[key] = await readFile(file);
    console.log(`readme:art → screenshot ${spec.route}${spec.scroll ? ` @${spec.scroll}` : ''}`);
  }
  await shotPage.close();

  const render = await browser.newPage({ viewport: { width: 1440, height: 1920 }, deviceScaleFactor: 1, bypassCSP: true });
  const renderHtml = async (html, file, width, height) => {
    await render.setViewportSize({ width, height });
    await render.setContent(html, { waitUntil: 'load' });
    await render.evaluate(() => document.fonts.ready);
    await render.waitForTimeout(120);
    await render.screenshot({ path: file, type: 'png', animations: 'disabled' });
    console.log(`readme:art → ${file.replace(`${root}${process.platform === 'win32' ? '\\' : '/'}`, '')}`);
  };

  if (wants('cover')) await renderHtml(cover(shots), join(coversDir, 'cover.png'), 2400, 1350);

  for (const p of POSTERS) {
    if (!wants(p.no)) continue;
    const html = p.kind === 'themes'
      ? themesPoster(p)
      : p.kind === 'api'
        ? apiPoster(p)
        : p.kind === 'quality'
          ? qualityPoster(p)
          : p.kind === 'feature'
            ? featurePoster(p, shots)
            : platePoster(p, shots);
    await renderHtml(html, join(coversDir, `poster-${p.no}.png`), 1440, 1920);
  }

  await render.close();
} finally {
  await browser.close();
  server.close();
  await rm(tmp, { recursive: true, force: true });
}