#!/usr/bin/env node
/**
 * Builds the README cover + twelve section posters.
 *
 * Everything is drawn locally: system fonts are never used, no network request is made and
 * no third-party image is fetched. The result is deterministic enough to commit.
 *
 *   node scripts/readme-art.mjs
 *   → docs/media/covers/cover.png
 *   → docs/media/covers/poster-01.png … poster-12.png
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'media', 'covers');
const font = (name) => readFile(path.join(root, 'packages', 'fonts', 'web', name));
const symbolSvg = await readFile(path.join(root, 'apps', 'web', 'public', 'brand', 'persiana-symbol-on-dark.svg'), 'utf8');

const [cormorant, cormorantItalic, ebGaramondItalic, amiri, amiriBold] = await Promise.all([
  font('CormorantGaramond-VF.woff2'),
  font('CormorantGaramond-Italic-VF.woff2'),
  font('EBGaramond-Italic-VF.woff2'),
  font('Amiri-Regular.woff2'),
  font('Amiri-Bold.woff2'),
]);

const fontFace = (family, style, data, extra = '') => `@font-face{font-family:'${family}';font-style:${style};font-weight:${extra || '100 900'};src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');font-display:block}`;

const FONTS = [
  fontFace('Cormorant', 'normal', cormorant),
  fontFace('Cormorant', 'italic', cormorantItalic),
  fontFace('Garamond', 'italic', ebGaramondItalic),
  fontFace('Amiri', 'normal', amiri, '400'),
  fontFace('Amiri', 'normal', amiriBold, '700'),
].join('\n');

const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BASE_CSS = `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;background:#101010}
  body{font-family:'Cormorant',serif;color:#F5F1E8;-webkit-font-smoothing:antialiased}
  .art{position:relative;overflow:hidden;background:
    radial-gradient(ellipse at 24% 12%, rgba(61,180,186,.20) 0%, rgba(35,75,115,.62) 28%, rgba(16,25,36,.96) 62%, #0d0d0d 100%),
    linear-gradient(155deg,#101923 0%,#101010 58%,#14110c 100%);}
  .art::before{content:'';position:absolute;inset:0;background-image:
    radial-gradient(circle at 50% 50%, rgba(197,161,91,.20) 0 1px, transparent 1.6px);
    background-size:26px 26px;opacity:.30;mask-image:linear-gradient(to bottom,rgba(0,0,0,.85),transparent 78%)}
  .art::after{content:'';position:absolute;inset:0;background:
    linear-gradient(90deg,transparent 49.8%,rgba(197,161,91,.10) 50%,transparent 50.2%),
    linear-gradient(0deg,transparent 49.8%,rgba(197,161,91,.08) 50%,transparent 50.2%);
    opacity:.5;pointer-events:none}
  .frame{position:absolute;inset:28px;border:1px solid rgba(197,161,91,.66);pointer-events:none}
  .frame::before{content:'';position:absolute;inset:10px;border:1px solid rgba(197,161,91,.24)}
  .corner{position:absolute;width:74px;height:74px;border:1px solid #C5A15B;opacity:.9}
  .corner.tl{top:28px;left:28px;border-right:0;border-bottom:0}
  .corner.tr{top:28px;right:28px;border-left:0;border-bottom:0}
  .corner.bl{bottom:28px;left:28px;border-right:0;border-top:0}
  .corner.br{bottom:28px;right:28px;border-left:0;border-top:0}
  .symbol{filter:drop-shadow(0 0 26px rgba(197,161,91,.24))}
  .symbol svg{width:100%;height:100%;display:block}
  .kicker{font-family:'Garamond',serif;font-style:italic;letter-spacing:.32em;text-transform:uppercase;color:#C5A15B}
  .rule{height:1px;background:linear-gradient(90deg,transparent,#C5A15B 18%,#E4D2A6 50%,#C5A15B 82%,transparent)}
  .gold{color:#C5A15B}.champagne{color:#E4D2A6}.muted{color:#B9A88D}
  .fa{direction:rtl;font-family:'Amiri',serif;color:#E4D2A6}
`;

const cover = () => `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}${BASE_CSS}
  .art{width:1600px;height:900px}
  .content{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 150px}
  .symbol{width:150px;height:150px;margin-bottom:24px;opacity:.95}
  .kicker{font-size:19px;margin-bottom:20px}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:150px;line-height:.92;letter-spacing:.15em;margin-left:.15em;
     background:linear-gradient(180deg,#F7EAC8 0%,#E4D2A6 32%,#C5A15B 66%,#9A7838 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
  .fa{font-size:42px;line-height:1.4;margin-top:6px;letter-spacing:.02em}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:27px;line-height:1.5;color:#D9CFBC;max-width:900px;margin-top:30px}
  .rule{width:560px;margin:34px 0 26px}
  .stats{font-family:'Garamond',serif;font-size:18px;letter-spacing:.24em;text-transform:uppercase;color:#C5A15B}
  .footer{position:absolute;left:0;right:0;bottom:64px;text-align:center;font-family:'Garamond',serif;font-style:italic;font-size:17px;letter-spacing:.13em;color:#9B968C}
  .footer b{color:#E4D2A6;font-weight:400}
</style></head><body><main class="art">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="content">
    <div class="symbol">${symbolSvg}</div>
    <div class="kicker">Persian Heritage · Atlas of Iran</div>
    <h1>PERSIANA</h1>
    <div class="fa">میراث پارسی</div>
    <p class="lede">A bilingual, museum-grade atlas of Iran’s world heritage, its kings and its empires — built to be read slowly.</p>
    <div class="rule"></div>
    <div class="stats">10 UNESCO works · 22 kings · 9 empires</div>
  </div>
  <div class="footer"><b>MFC Atash</b> · github.com/MFCAtash/PERSIANA</div>
</main></body></html>`;

const posters = [
  {
    no: '01', kicker: 'The Atlas', title: 'Heritage of Iran', fa: 'میراث جهانی ایران',
    lede: 'Ten UNESCO World Heritage works, from Persepolis and Pasargadae to the Hyrcanian forests — each with its own gallery, map and sources.',
    stats: [['10', 'world heritage works'], ['2', 'languages'], ['0', 'misattributed images']],
  },
  {
    no: '02', kicker: 'Vertical Slice', title: 'Persepolis', fa: 'تخت جمشید',
    lede: 'The ceremonial capital of the Achaemenids: the Gate of All Nations, the Apadana reliefs and the stone stairways of a world empire.',
    stats: [['518 BC', 'construction begins'], ['114', 'UNESCO ID'], ['1979', 'inscribed']],
  },
  {
    no: '03', kicker: 'Royal Archive', title: 'Kings of Iran', fa: 'پادشاهان ایران',
    lede: 'Twenty-two reigns across the Iranian plateau, with dynasty, reign span, monuments and a fact file for every king.',
    stats: [['22', 'kings'], ['9', 'empires'], ['100%', 'own galleries']],
  },
  {
    no: '04', kicker: 'Royal Archive', title: 'Empires & Governments', fa: 'حکومت‌های ایران',
    lede: 'Nine Iranian empires and dynasties — Achaemenid, Parthian, Sasanian, Safavid, Qajar and more — linked to the kings who shaped them.',
    stats: [['9', 'dynasties'], ['22', 'royal portraits'], ['1', 'connected timeline']],
  },
  {
    no: '05', kicker: 'Language', title: 'Bilingual by Design', fa: 'دوزبانه، از بنیاد',
    lede: 'Persian is the primary voice; English is a full second edition. Every interface string, route and content body has both.',
    stats: [['781', 'UI strings per locale'], ['2', 'content editions'], ['RTL', 'and LTR layout']],
  },
  {
    no: '06', kicker: 'Editorial', title: 'The Reading Room', fa: 'اتاق خواندن',
    lede: 'A quiet editorial surface: poetic epigraphs, numbered sections, sources, reading comfort, print view and no noise.',
    stats: [['AA', 'contrast target'], ['1', 'column of prose'], ['0', 'autoplay traps']],
  },
  {
    no: '07', kicker: 'Design System', title: 'One Token Source', fa: 'سیستم طراحی',
    lede: 'Twelve Iranian art-and-architecture theme families with cinematic and editorial modes, compiled from one token source into CSS, Tailwind, TypeScript and Figma.',
    stats: [['12', 'theme families'], ['2', 'modes'], ['1', 'token source']],
  },
  {
    no: '08', kicker: 'Frontend', title: 'Static, Fast, Precise', fa: 'فرانت‌اند',
    lede: 'Next.js 16 App Router, React 19 and a fully static export: 169 pre-rendered pages, progressive islands, zero runtime database.',
    stats: [['169', 'static pages'], ['≤176KB', 'JS budget'], ['0.000', 'desktop CLS']],
  },
  {
    no: '09', kicker: 'Backend', title: 'FastAPI & PostGIS', fa: 'بک‌اند و API',
    lede: 'A read-only FastAPI service over PostgreSQL + PostGIS with Alembic migrations, OpenAPI contracts and a static fallback.',
    stats: [['16', 'API routes'], ['15', 'database tables'], ['100%', 'contract-tested']],
  },
  {
    no: '10', kicker: 'Quality', title: 'Accessible by Default', fa: 'دسترسی‌پذیری',
    lede: 'WCAG 2.2 AA is a build gate, not an afterthought: keyboard paths, focus management, reduced motion and axe at three viewports.',
    stats: [['504', 'axe checks'], ['0', 'violations'], ['326', 'E2E tests']],
  },
  {
    no: '11', kicker: 'Performance', title: 'Budgets That Hold', fa: 'کارایی',
    lede: 'Byte budgets are checked on every build — JS, CSS, HTML, fonts and images are all accounted for before shipping, and every audited route stays inside its budget.',
    stats: [['176KB', 'JS budget'], ['51KB', 'CSS budget'], ['0', 'budget misses']],
  },
  {
    no: '12', kicker: 'Operations', title: 'Built to Stay Up', fa: 'دِو‌اوپس و پایش',
    lede: 'Docker, Nginx, backups with restore drills, rollback, uptime checks and a security policy — the unglamorous half of a real site.',
    stats: [['10', 'workflows'], ['18', 'preflight checks'], ['1', 'restore drill']],
  },
];

const poster = (p) => `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}${BASE_CSS}
  .art{width:1080px;height:1440px}
  .content{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:120px 94px 118px}
  .top{position:absolute;top:78px;left:94px;right:94px;display:flex;align-items:flex-start;justify-content:space-between}
  .symbol{width:88px;height:88px;opacity:.92}
  .motif{position:absolute;top:178px;left:50%;transform:translateX(-50%);width:540px;height:540px;opacity:.62;pointer-events:none;filter:drop-shadow(0 0 30px rgba(197,161,91,.12))}
  .motif svg{width:100%;height:100%;display:block}
  .index{font-family:'Cormorant',serif;font-size:86px;line-height:1;color:rgba(197,161,91,.34);letter-spacing:.02em}
  .kicker{font-size:17px;margin-bottom:26px}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:88px;line-height:.98;letter-spacing:.005em;color:#F5F1E8;max-width:860px}
  h1 .accent{color:#C5A15B}
  .fa{font-size:40px;line-height:1.45;margin-top:18px}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:25px;line-height:1.52;color:#D9CFBC;max-width:800px;margin-top:30px}
  .rule{width:100%;margin:42px 0 30px}
  .stats{display:flex;gap:44px;flex-wrap:wrap}
  .stat b{display:block;font-family:'Cormorant',serif;font-weight:600;font-size:40px;line-height:1;color:#E4D2A6;letter-spacing:.01em}
  .stat span{display:block;font-family:'Garamond',serif;font-size:14px;letter-spacing:.17em;text-transform:uppercase;color:#9B968C;margin-top:9px}
  .foot{position:absolute;left:94px;right:94px;bottom:58px;display:flex;justify-content:space-between;align-items:center;font-family:'Garamond',serif;font-size:14px;letter-spacing:.15em;text-transform:uppercase;color:#7D7568}
  .foot b{font-weight:400;color:#C5A15B}
</style></head><body><main class="art">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="top"><div class="symbol">${symbolSvg}</div><div class="index">${p.no}</div></div>
  <div class="motif"><svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="none" stroke="#C5A15B" stroke-width="1.1">
    <circle cx="300" cy="300" r="268" opacity=".32"/><circle cx="300" cy="300" r="238" opacity=".18" stroke-dasharray="2 9"/>
    <path d="M112 552 V308 C112 172 300 74 300 74 C300 74 488 172 488 308 V552" opacity=".5"/>
    <path d="M142 552 V316 C142 202 300 114 300 114 C300 114 458 202 458 316 V552" opacity=".26"/>
    <path d="M172 552 V324 C172 232 300 154 300 154 C300 154 428 232 428 324 V552" opacity=".16"/>
    <g transform="translate(300 300)">
      <path d="M0-158 L40-96 L112-112 L96-40 L158 0 L96 40 L112 112 L40 96 L0 158 L-40 96 L-112 112 L-96 40 L-158 0 L-96-40 L-112-112 L-40-96 Z" opacity=".58"/>
      <path d="M0-104 L26-63 L74-74 L63-26 L104 0 L63 26 L74 74 L26 63 L0 104 L-26 63 L-74 74 L-63 26 L-104 0 L-63-26 L-74-74 L-26-63 Z" opacity=".34"/>
      <circle r="58" opacity=".55"/><circle r="34" opacity=".3"/><circle r="9" fill="#C5A15B" stroke="none"/>
      <g opacity=".28"><path d="M0-268 V-158 M0 158 V268 M-268 0 H-158 M158 0 H268"/></g>
    </g>
  </g></svg></div>
  <div class="content">
    <div class="kicker">${esc(p.kicker)}</div>
    <h1>${esc(p.title)}</h1>
    <div class="fa">${esc(p.fa)}</div>
    <p class="lede">${esc(p.lede)}</p>
    <div class="rule"></div>
    <div class="stats">${p.stats.map(([n, label]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(label)}</span></div>`).join('')}</div>
  </div>
  <div class="foot"><span><b>PERSIANA</b> · Heritage of Iran</span><span>MFC Atash</span></div>
</main></body></html>`;

await mkdir(outDir, { recursive: true });
const tmp = await path.join(tmpdir(), `persiana-readme-art-${process.pid}`);
await mkdir(tmp, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const render = async (html, file, width, height) => {
    await page.setViewportSize({ width, height });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: file, type: 'png' });
    console.log(`readme:art → ${path.relative(root, file)}`);
  };
  await render(cover(), path.join(outDir, 'cover.png'), 1600, 900);
  for (const p of posters) {
    await render(poster(p), path.join(outDir, `poster-${p.no}.png`), 1080, 1440);
  }
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}