#!/usr/bin/env node
/**
 * LEGACY — builds the retired page-pattern and theme poster collection.
 *
 * The active README collection is the 15-piece "Gate of the Atlas" set produced by
 * scripts/readme-art.mjs. These earlier page-pattern and per-theme plates are kept
 * in docs/media/covers/archive/legacy-v1/ for reference only and are no longer
 * embedded in the README.
 *
 * Every screenshot is captured from the local static export (apps/web/out), every
 * font and ornament is loaded from the repository, and no network request is made.
 *
 *   node scripts/readme-posters.mjs
 *   → docs/media/covers/archive/legacy-v1/pages/page-01.png … page-20.png
 *   → docs/media/covers/archive/legacy-v1/themes/theme-01.png … theme-12.png
 */
import { createServer } from 'node:http';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = join(root, 'apps', 'web', 'out');
const covers = join(root, 'docs', 'media', 'covers');
const archiveDir = join(covers, 'archive', 'legacy-v1');
const pagesDir = join(archiveDir, 'pages');
const themesDir = join(archiveDir, 'themes');
const tmp = join(root, '.tmp', 'readme-posters');

const font = (name) => readFile(join(root, 'packages', 'fonts', 'web', name));
const [cormorant, cormorantItalic, garamondItalic, amiri, amiriBold] = await Promise.all([
  font('CormorantGaramond-VF.woff2'),
  font('CormorantGaramond-Italic-VF.woff2'),
  font('EBGaramond-Italic-VF.woff2'),
  font('Amiri-Regular.woff2'),
  font('Amiri-Bold.woff2'),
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
].join('\n');

const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BASE = `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;background:#0b0f14}
  body{font-family:'Cormorant',serif;color:#F5F1E8;-webkit-font-smoothing:antialiased}
  .poster{position:relative;overflow:hidden;background:
    radial-gradient(ellipse at 18% 8%, color-mix(in srgb, var(--accent) 26%, transparent) 0%, transparent 46%),
    radial-gradient(ellipse at 82% 72%, color-mix(in srgb, var(--accent2) 18%, transparent) 0%, transparent 48%),
    linear-gradient(155deg, #0d1822 0%, #0c1118 52%, #0d0b09 100%);
    color:#F5F1E8;isolation:isolate}
  .poster::before{content:'';position:absolute;inset:0;background-image:
    radial-gradient(circle at 50% 50%, rgba(197,161,91,.16) 0 1px, transparent 1.5px);
    background-size:24px 24px;opacity:.22;mask-image:linear-gradient(to bottom,rgba(0,0,0,.8),transparent 72%)}
  .poster::after{content:'';position:absolute;inset:0;background:
    linear-gradient(90deg,transparent 49.9%,rgba(197,161,91,.08) 50%,transparent 50.1%),
    linear-gradient(0deg,transparent 49.9%,rgba(197,161,91,.06) 50%,transparent 50.1%);
    opacity:.45;pointer-events:none}
  .frame{position:absolute;inset:26px;border:1px solid rgba(197,161,91,.62);pointer-events:none}
  .frame::before{content:'';position:absolute;inset:9px;border:1px solid rgba(197,161,91,.22)}
  .corner{position:absolute;width:66px;height:66px;border:1px solid #C5A15B;opacity:.9;z-index:3}
  .corner.tl{top:26px;left:26px;border-right:0;border-bottom:0}
  .corner.tr{top:26px;right:26px;border-left:0;border-bottom:0}
  .corner.bl{bottom:26px;left:26px;border-right:0;border-top:0}
  .corner.br{bottom:26px;right:26px;border-left:0;border-top:0}
  .brand{width:84px;height:84px;filter:drop-shadow(0 0 20px color-mix(in srgb, var(--accent) 30%, transparent))}
  .brand svg{width:100%;height:100%;display:block}
  .kicker{font-family:'Garamond',serif;font-style:italic;letter-spacing:.30em;text-transform:uppercase;color:#C5A15B;font-size:15px}
  .fa{direction:rtl;font-family:'Amiri',serif;color:#E4D2A6}
  .rule{height:1px;background:linear-gradient(90deg,transparent,#C5A15B 12%,#E4D2A6 50%,#C5A15B 88%,transparent)}
  .muted{color:#9B968C}
`;

const PAGE_POSTERS = [
  {
    no: '01', route: '/fa/', path: 'fa/', title: 'The Front Door', fa: 'در ورودی',
    kicker: 'Home', accent: '#C5A15B', accent2: '#3DB4BA',
    lede: 'A cinematic Persian-first landing page: a three-frame Persepolis triptych, the atlas promise, and quiet paths into every section.',
  },
  {
    no: '02', route: '/fa/works/', path: 'fa/works/', title: 'Heritage Atlas', fa: 'اطلس میراث',
    kicker: 'Works · Index', accent: '#C5A15B', accent2: '#6F9BCB',
    lede: 'Ten UNESCO World Heritage works in one filterable, searchable catalogue with categories, periods, provinces and image-led cards.',
  },
  {
    no: '03', route: '/fa/works/persepolis/', path: 'fa/works/persepolis/', title: 'Persepolis', fa: 'تخت جمشید',
    kicker: 'Works · Detail', accent: '#C5A15B', accent2: '#AE8D48',
    lede: 'The vertical slice: structured facts, a source-aware draft note, timeline, gallery, map position, credits and a long-form reading surface.',
  },
  {
    no: '04', route: '/fa/kings/', path: 'fa/kings/', title: 'Kings of Iran', fa: 'پادشاهان ایران',
    kicker: 'Royal Archive · Index', accent: '#D2B374', accent2: '#7A5F2E',
    lede: 'Twenty-two reigns presented as a royal archive, with dynasty, reign span, portrait cover and a path into each biography.',
  },
  {
    no: '05', route: '/fa/kings/cyrus-the-great/', path: 'fa/kings/cyrus-the-great/', title: 'Cyrus the Great', fa: 'کوروش بزرگ',
    kicker: 'Royal Archive · Detail', accent: '#D2B374', accent2: '#C5A15B',
    lede: 'A single reign in full: portrait, reign bar, bilingual biography, related kings, gallery and a side-by-side comparison entry point.',
  },
  {
    no: '06', route: '/fa/empires/', path: 'fa/empires/', title: 'Empires & Governments', fa: 'حکومت‌های ایران',
    kicker: 'Empires · Index', accent: '#6F9BCB', accent2: '#C5A15B',
    lede: 'Nine Iranian empires and dynasties, connected to the kings who shaped them and to the monuments that survive them.',
  },
  {
    no: '07', route: '/fa/empires/achaemenid/', path: 'fa/empires/achaemenid/', title: 'The Achaemenids', fa: 'هخامنشیان',
    kicker: 'Empires · Detail', accent: '#6F9BCB', accent2: '#C5A15B',
    lede: 'An empire page with its own visual family, narrative, related kings, gallery and links into the atlas.',
  },
  {
    no: '08', route: '/fa/explore/', path: 'fa/explore/', title: 'Explore the Plateau', fa: 'کاوش فلات ایران',
    kicker: 'Map', accent: '#3DB4BA', accent2: '#6F9BCB',
    lede: 'An accessible map with keyboard-focusable pins, a parallel ordered list, category and period facets, and a lazy island that reserves its geometry.',
  },
  {
    no: '09', route: '/fa/gallery/', path: 'fa/gallery/', title: 'The Image Gallery', fa: 'گالری تصاویر',
    kicker: 'Gallery', accent: '#C5A15B', accent2: '#3DB4BA',
    lede: 'Art-directed, responsive galleries with captions, credits, filters and a keyboard-accessible lightbox — every image tied to its own work.',
  },
  {
    no: '10', route: '/fa/timeline/', path: 'fa/timeline/', title: 'A Timeline of Iran', fa: 'خط زمانی ایران',
    kicker: 'Timeline', accent: '#D2B374', accent2: '#AE8D48',
    lede: 'A chronological reading of dynasties, reigns and monuments, designed to make three thousand years legible without flattening them.',
  },
  {
    no: '11', route: '/fa/dynasties/', path: 'fa/dynasties/', title: 'Dynasties at a Glance', fa: 'دودمان‌ها در یک نگاه',
    kicker: 'Dynasties', accent: '#AE8D48', accent2: '#C5A15B',
    lede: 'A comparative view of Iranian dynasties with reign spans, capitals, monuments and the kings who belong to each house.',
  },
  {
    no: '12', route: '/fa/compare/', path: 'fa/compare/', title: 'Compare the Reigns', fa: 'مقایسهٔ پادشاهان',
    kicker: 'Compare', accent: '#C5A15B', accent2: '#6F9BCB',
    lede: 'Place two kings or empires side by side: reign, dynasty, monuments, gallery and the facts that distinguish them.',
  },
  {
    no: '13', route: '/fa/stories/', path: 'fa/stories/', title: 'Stories from the Atlas', fa: 'داستان‌های اطلس',
    kicker: 'Stories · Index', accent: '#C5A15B', accent2: '#3DB4BA',
    lede: 'Short and long-form stories that open the archive: objects, places, materials and the people behind them.',
  },
  {
    no: '14', route: '/fa/stories/persepolis-lamassu/', path: 'fa/stories/persepolis-lamassu/', title: 'The Lamassu', fa: 'لاماسو',
    kicker: 'Stories · Detail', accent: '#C5A15B', accent2: '#AE8D48',
    lede: 'A story page with a poetic epigraph, reading-time estimate, numbered sources, table of contents and reading-comfort controls.',
  },
  {
    no: '15', route: '/fa/journal/', path: 'fa/journal/', title: 'The Journal', fa: 'نشریه',
    kicker: 'Journal · Index', accent: '#D2B374', accent2: '#6F9BCB',
    lede: 'Editorial articles with a verified bilingual long-form piece, article-level Open Graph cards and a print-friendly reading layout.',
  },
  {
    no: '16', route: '/fa/journal/ten-iranian-world-heritage-works/', path: 'fa/journal/ten-iranian-world-heritage-works/', title: 'Ten World Heritage Works', fa: 'ده اثر میراث جهانی',
    kicker: 'Journal · Article', accent: '#C5A15B', accent2: '#3DB4BA',
    lede: 'The verified bilingual article: numbered sources, scroll-spy contents, reading comfort, share/copy actions and a clean print view.',
  },
  {
    no: '17', route: '/fa/video/', path: 'fa/video/', title: 'Moving Images', fa: 'تصاویر متحرک',
    kicker: 'Video', accent: '#3DB4BA', accent2: '#C5A15B',
    lede: 'Self-hosted video facades with captions, credits and no third-party embeds; media loads only when the visitor asks for it.',
  },
  {
    no: '18', route: '/fa/favorites/', path: 'fa/favorites/', title: 'Your Collection', fa: 'مجموعهٔ شما',
    kicker: 'Favorites', accent: '#D2B374', accent2: '#AE8D48',
    lede: 'A local-first favorites view: save works, kings and stories without an account, then return to a personal reading list.',
  },
  {
    no: '19', route: '/fa/about/', title: 'About & Editorial', fa: 'درباره و صفحه‌های ثابت',
    kicker: 'Editorial Pages', accent: '#C5A15B', accent2: '#6F9BCB',
    lede: 'The static editorial layer — about, contact and privacy — written as part of the same quiet, typographic system.',
    gridTitle: 'One quiet editorial layer',
    screens: [
      { path: 'fa/about/', route: '/fa/about/', label: 'About & editorial' },
      { path: 'fa/contact/', route: '/fa/contact/', label: 'Contact' },
      { path: 'fa/privacy/', route: '/fa/privacy/', label: 'Privacy' },
    ],
  },
  {
    no: '20', route: '/fa/design/', title: 'The Design System', fa: 'سیستم طراحی',
    kicker: 'Design · Ideas · Lab', accent: '#6F9BCB', accent2: '#3DB4BA',
    lede: 'A living design room: tokens, type pairings, maqam theme families, component states, the ideas lab and the feature lab, all rendered from the same source.',
    gridTitle: 'One living design room',
    screens: [
      { path: 'fa/design/', route: '/fa/design/', label: 'Design system' },
      { path: 'fa/design/ideas/', route: '/fa/design/ideas/', label: 'Ideas lab' },
      { path: 'fa/design/lab/', route: '/fa/design/lab/', label: 'Feature lab' },
    ],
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

/* ------------------------------------------------------------------ */
/*  Per-theme line ornaments (600 × 600 viewBox, centre at 300 300)   */
/* ------------------------------------------------------------------ */

const pearls = (cx, cy, r, count, dotR, color) => {
  const dots = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    dots.push(`<circle cx="${(cx + Math.cos(t) * r).toFixed(1)}" cy="${(cy + Math.sin(t) * r).toFixed(1)}" r="${dotR}"/>`);
  }
  return `<g fill="${color}" stroke="none" opacity=".55">${dots.join('')}</g>`;
};

const ORNAMENTS = {
  'persepolis-stone': (a) => `
    <circle cx="300" cy="146" r="22" opacity=".8"/>
    <path d="M300 124 V108 M288 130 L280 116 M312 130 L320 116" opacity=".5"/>
    <path d="M278 148 C238 128 188 128 146 148 C184 148 220 158 252 172 Z" opacity=".6"/>
    <path d="M322 148 C362 128 412 128 454 148 C416 148 380 158 348 172 Z" opacity=".6"/>
    <path d="M278 158 C240 146 196 148 162 164 M322 158 C360 146 404 148 438 164" opacity=".32"/>
    <path d="M212 246 H388 M222 260 H378" opacity=".75"/>
    <path d="M236 246 C222 232 208 232 200 242 C210 244 218 252 224 264 M364 246 C378 232 392 232 400 242 C390 244 382 252 376 264" opacity=".65"/>
    <path d="M224 264 C246 276 270 274 282 258 M376 264 C354 276 330 274 318 258" opacity=".5"/>
    <path d="M252 276 V470 M272 276 V470 M292 276 V470 M300 276 V470 M308 276 V470 M328 276 V470 M348 276 V470" opacity=".62"/>
    <path d="M244 276 H356" opacity=".4"/>
    <path d="M228 470 H372 M218 482 H382 M208 494 H392" opacity=".75"/>`,

  'naqsh-tile': (a, s) => `
    <rect x="195" y="195" width="210" height="210" opacity=".75"/>
    <rect x="195" y="195" width="210" height="210" transform="rotate(45 300 300)" opacity=".5"/>
    <circle cx="300" cy="300" r="104" opacity=".5"/>
    <circle cx="300" cy="300" r="70" opacity=".45" stroke="${s}"/>
    ${[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => `<path d="M300 292 C286 258 286 228 300 196 C314 228 314 258 300 292 Z" transform="rotate(${deg} 300 300)" opacity=".58"/>`).join('')}
    <circle cx="300" cy="300" r="14" fill="${a}" stroke="none" opacity=".85"/>
    <circle cx="300" cy="195" r="6" fill="${s}" stroke="none" opacity=".8"/>
    <circle cx="405" cy="300" r="6" fill="${s}" stroke="none" opacity=".8"/>
    <circle cx="300" cy="405" r="6" fill="${s}" stroke="none" opacity=".8"/>
    <circle cx="195" cy="300" r="6" fill="${s}" stroke="none" opacity=".8"/>`,

  'chogha-adobe': (a) => `
    <circle cx="300" cy="152" r="44" opacity=".5"/>
    <path d="M300 86 V66 M260 106 L246 90 M340 106 L354 90 M246 152 H226 M374 152 H354" opacity=".38"/>
    <path d="M300 252 H356 V300 H394 V356 H432 V430 H168 V356 H206 V300 H244 V252 Z" opacity=".85"/>
    <path d="M300 252 V430 M272 252 V430 M328 252 V430 M206 356 V430 M394 356 V430" opacity=".3"/>
    <path d="M278 252 V266 H286 V282 H294 V298 H302 V314 H310 V330 H318 V346 H326 V362 H334 V378 H342 V394 H350 V410 H358 V426 H366 V430" opacity=".5"/>
    <path d="M168 430 H432 M156 444 H444" opacity=".55"/>`,

  'pasargadae-green': (a, s) => `
    <path d="M120 470 L190 380 L240 430 L300 350 L360 430 L410 380 L480 470" opacity=".3"/>
    <path d="M254 300 H346 M260 288 H340 M246 300 V336 M354 300 V336 M246 336 H354" opacity=".72"/>
    <path d="M268 300 V336 M284 300 V336 M300 300 V336 M316 300 V336 M332 300 V336" opacity=".5"/>
    <path d="M300 456 V350" opacity=".7" stroke="${s}"/>
    <path d="M210 456 L272 300 M390 456 L328 300" opacity=".32"/>
    <path d="M200 470 C184 420 194 360 210 330 C226 360 236 420 220 470 Z" opacity=".62"/>
    <path d="M400 470 C384 420 394 360 410 330 C426 360 436 420 420 470 Z" opacity=".62"/>
    <path d="M250 470 C242 442 247 414 254 398 C261 414 266 442 258 470 Z M350 470 C342 442 347 414 354 398 C361 414 366 442 358 470 Z" opacity=".42"/>
    <path d="M150 470 H450" opacity=".5"/>`,

  'bisotun-stone': (a, s) => `
    <path d="M180 170 C180 152 198 144 212 152 C220 132 250 132 258 152 C276 146 292 158 290 174 C310 176 316 196 300 206 H184 C164 206 160 178 180 170 Z" opacity=".42"/>
    <path d="M120 470 L190 320 L236 366 L300 220 L368 360 L414 316 L480 470 Z" opacity=".68"/>
    <path d="M300 220 V470 M190 320 L210 470 M414 316 L392 470" opacity=".22"/>
    <rect x="236" y="330" width="128" height="92" rx="4" opacity=".8"/>
    <path d="M236 354 H364 M236 398 H364" opacity=".32"/>
    <circle cx="270" cy="370" r="7" opacity=".8"/>
    <path d="M270 378 V402 M256 388 H284 M270 402 L260 418 M270 402 L280 418" opacity=".62"/>
    <path d="M306 360 H352 M306 370 H352 M306 380 H344 M306 390 H352 M306 400 H338" opacity=".5"/>
    <path d="M150 452 Q168 444 186 452 T222 452 T258 452 M342 452 Q360 444 378 452 T414 452 T450 452" opacity=".4" stroke="${s}"/>`,

  'takht-fire': (a, s) => `
    <circle cx="300" cy="260" r="150" opacity=".28"/>
    <circle cx="300" cy="260" r="132" opacity=".18" stroke-dasharray="2 8"/>
    <circle cx="300" cy="260" r="96" opacity=".34" stroke="${s}"/>
    <path d="M300 168 C282 200 278 224 300 246 C322 224 318 200 300 168 Z" opacity=".8"/>
    <path d="M272 252 C252 224 248 196 258 176 C262 204 278 216 292 246 Z M328 252 C348 224 352 196 342 176 C338 204 322 216 308 246 Z" opacity=".52"/>
    <path d="M254 300 H346 L332 322 H268 Z" opacity=".82"/>
    <path d="M282 322 H318 V420 H282 Z" opacity=".68"/>
    <path d="M300 336 V408 M288 350 H312" opacity=".32"/>
    <path d="M240 420 H360 M224 436 H376 M206 452 H394" opacity=".78"/>`,

  'armenian-basalt': (a) => `
    <path d="M300 148 L364 250 H236 Z" opacity=".78"/>
    <path d="M300 148 V250 M300 148 L268 250 M300 148 L332 250" opacity=".32"/>
    <path d="M236 250 H364 V292 H236 Z" opacity=".68"/>
    <path d="M258 250 V292 M300 250 V292 M342 250 V292" opacity=".38"/>
    <path d="M222 430 V330 C222 304 250 304 250 330 V430 M350 430 V330 C350 304 378 304 378 330 V430" opacity=".52"/>
    <path d="M262 430 V360 C262 320 300 296 300 296 C300 296 338 320 338 360 V430" opacity=".8"/>
    <path d="M300 296 V430" opacity=".32"/>
    <path d="M292 348 H308 V372 H292 Z" opacity=".52"/>
    <path d="M222 380 H250 M350 380 H378" opacity=".26"/>
    <path d="M204 430 H396 M194 444 H406 M184 458 H416" opacity=".68"/>`,

  'shushtar-water': (a, s) => `
    <circle cx="300" cy="270" r="110" opacity=".78"/>
    <circle cx="300" cy="270" r="84" opacity=".32" stroke="${s}"/>
    <circle cx="300" cy="270" r="18" opacity=".78"/>
    <path d="M300 160 V380 M190 270 H410 M222 192 L378 348 M378 192 L222 348" opacity=".42"/>
    <path d="M300 144 V160 M300 380 V396 M174 270 H190 M410 270 H426 M211 181 L222 192 M378 348 L389 359 M389 181 L378 192 M222 348 L211 359" opacity=".5"/>
    <path d="M196 470 V436 C196 410 236 410 236 436 V470 M262 470 V436 C262 410 302 410 302 436 V470 M328 470 V436 C328 410 368 410 368 436 V470" opacity=".55"/>
    <path d="M126 486 Q152 474 178 486 T230 486 T282 486 T334 486 T386 486 T438 486 T490 486" opacity=".62" stroke="${s}"/>
    <path d="M146 502 Q172 490 198 502 T250 502 T302 502 T354 502 T406 502 T458 502" opacity=".34" stroke="${s}"/>`,

  'persian-garden': (a, s) => `
    <rect x="180" y="180" width="240" height="240" opacity=".75"/>
    <rect x="192" y="192" width="216" height="216" opacity=".32"/>
    <rect x="292" y="180" width="16" height="240" fill="${s}" opacity=".26" stroke="none"/>
    <rect x="180" y="292" width="240" height="16" fill="${s}" opacity=".26" stroke="none"/>
    <path d="M300 180 V420 M180 300 H420" opacity=".65" stroke="${s}"/>
    <rect x="270" y="270" width="60" height="60" fill="${a}" fill-opacity=".1" opacity=".85"/>
    <circle cx="300" cy="300" r="14" opacity=".78"/>
    <circle cx="300" cy="300" r="27" opacity=".32"/>
    <path d="M220 270 C212 246 216 224 226 212 C236 224 240 246 232 270 Z M380 270 C372 246 376 224 386 212 C396 224 400 246 392 270 Z M220 388 C212 364 216 342 226 330 C236 342 240 364 232 388 Z M380 388 C372 364 376 342 386 330 C396 342 400 364 392 388 Z" opacity=".55"/>
    <circle cx="226" cy="246" r="3" fill="${a}" stroke="none" opacity=".55"/>
    <circle cx="386" cy="246" r="3" fill="${a}" stroke="none" opacity=".55"/>
    <circle cx="226" cy="360" r="3" fill="${a}" stroke="none" opacity=".55"/>
    <circle cx="386" cy="360" r="3" fill="${a}" stroke="none" opacity=".55"/>
    <circle cx="180" cy="180" r="10" opacity=".65"/>
    <circle cx="420" cy="180" r="10" opacity=".65"/>
    <circle cx="180" cy="420" r="10" opacity=".65"/>
    <circle cx="420" cy="420" r="10" opacity=".65"/>`,

  'hyrcanian-mist': (a, s) => `
    <path d="M136 196 H464 M156 224 H444" opacity=".24"/>
    <path d="M120 390 C190 330 250 350 300 310 C360 340 420 320 480 370" opacity=".42"/>
    <path d="M120 420 C200 370 260 390 320 360 C380 380 430 370 480 400" opacity=".28"/>
    <path d="M220 470 V300 M220 344 L200 320 M220 330 L242 306" opacity=".7"/>
    <circle cx="220" cy="270" r="58" opacity=".46"/>
    <circle cx="196" cy="300" r="38" opacity=".32"/>
    <circle cx="246" cy="298" r="40" opacity=".32"/>
    <path d="M300 470 V250 M300 310 L276 282 M300 292 L326 264" opacity=".72"/>
    <circle cx="300" cy="212" r="70" opacity=".5"/>
    <circle cx="270" cy="250" r="44" opacity=".32"/>
    <circle cx="332" cy="246" r="46" opacity=".32"/>
    <path d="M380 470 V310 M380 350 L360 326 M380 338 L402 314" opacity=".66"/>
    <circle cx="380" cy="280" r="52" opacity=".42"/>
    <path d="M140 440 H460 M170 456 H430" opacity=".24" stroke="${s}"/>`,

  'safavid-isfahani': (a, s) => `
    <path d="M300 130 C260 168 236 220 236 286 C236 320 262 340 300 340 C338 340 364 320 364 286 C364 220 340 168 300 130 Z" opacity=".82"/>
    <path d="M300 130 V340" opacity=".28"/>
    <path d="M264 230 C286 252 314 252 336 230 M252 270 C280 296 320 296 348 270" opacity=".34" stroke="${s}"/>
    <path d="M300 130 V106 M300 112 C292 106 292 96 300 90 C308 96 308 106 300 112" opacity=".82"/>
    <path d="M236 340 H364 V370 H236 Z" opacity=".62"/>
    <path d="M256 340 V370 M278 340 V370 M322 340 V370 M344 340 V370" opacity=".32"/>
    <path d="M176 470 V250 M166 250 H186 M170 234 H182 M176 234 V212 M424 470 V250 M414 250 H434 M418 234 H430 M424 234 V212" opacity=".58"/>
    <path d="M216 470 V420 C216 386 258 370 300 330 C342 370 384 386 384 420 V470" opacity=".68"/>
    <path d="M246 470 V430 C246 408 272 396 300 366 C328 396 354 408 354 430 V470" opacity=".32"/>
    <path d="M230 436 H370 M240 448 H360" opacity=".24" stroke="${s}"/>
    <path d="M200 470 H400" opacity=".68"/>`,

  'sasanian-silver': (a) => `
    <circle cx="300" cy="300" r="172" opacity=".66"/>
    ${pearls(300, 300, 150, 28, 4.4, a)}
    <circle cx="300" cy="300" r="118" opacity=".42"/>
    <path d="M262 344 H338 V364 H262 Z" opacity=".8"/>
    <path d="M300 342 C272 320 264 292 272 268 C280 292 300 306 300 306 C300 306 320 292 328 268 C336 292 328 320 300 342 Z" opacity=".75"/>
    <circle cx="300" cy="242" r="18" opacity=".78"/>
    <path d="M262 322 C222 306 190 300 158 306 C188 318 220 332 254 342 Z M338 322 C378 306 410 300 442 306 C412 318 380 332 346 342 Z" opacity=".62"/>
    <path d="M252 338 C220 332 196 332 170 336 C198 344 224 350 250 350 Z M348 338 C380 332 404 332 430 336 C402 344 376 350 350 350 Z" opacity=".38"/>
    <path d="M262 364 C246 384 236 400 230 418 M338 364 C354 384 364 400 370 418" opacity=".38"/>`,
};

/* ------------------------------------------------------------------ */

const pagePoster = (p, shots) => {
  const single = shots.length === 1;
  const browser = (shot, extraClass = '') => `
    <div class="browser ${extraClass}">
      <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">persiana / ${esc(shot.route)}</span></div>
      <img src="data:image/jpeg;base64,${shot.data.toString('base64')}" alt="">
    </div>`;
  const screen = single
    ? `<div class="screen">${browser(shots[0])}</div>`
    : `<div class="screen-grid">
        ${shots.map((shot) => browser(shot)).join('')}
        ${shots.length % 2 === 1 ? `<div class="grid-note">
          <div><div class="k">In this pattern</div><h2>${esc(p.gridTitle ?? 'One system, three views')}</h2></div>
          <ul>${shots.map((shot) => `<li><b>${esc(shot.label ?? p.title)}</b><span>${esc(shot.route)}</span></li>`).join('')}</ul>
        </div>` : ''}
      </div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}${BASE}
  .poster{width:1080px;height:1440px;--accent:${p.accent};--accent2:${p.accent2}}
  .top{position:absolute;top:64px;left:70px;right:70px;display:flex;align-items:flex-start;justify-content:space-between;z-index:4}
  .index{font-family:'Cormorant',serif;font-size:74px;line-height:1;color:rgba(197,161,91,.38);letter-spacing:.02em}
  .screen{position:absolute;top:168px;left:70px;right:70px;height:620px;z-index:2}
  .browser{position:relative;height:100%;border:1px solid rgba(197,161,91,.55);border-radius:16px;overflow:hidden;background:#0a0d11;box-shadow:0 34px 80px rgba(0,0,0,.48),0 0 0 8px rgba(197,161,91,.05)}
  .bar{height:38px;display:flex;align-items:center;gap:7px;padding:0 14px;background:linear-gradient(180deg,#1a2027,#12171d);border-bottom:1px solid rgba(197,161,91,.22)}
  .dot{width:8px;height:8px;border-radius:50%;background:#4b5563}
  .dot:nth-child(1){background:#b45b4b}.dot:nth-child(2){background:#b9974f}.dot:nth-child(3){background:#4f8b70}
  .url{margin-left:12px;font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.04em;color:#9B968C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .browser img{display:block;width:100%;height:calc(100% - 38px);object-fit:cover;object-position:top center}
  .screen::after{content:'';position:absolute;inset:0;border-radius:16px;box-shadow:inset 0 0 0 1px rgba(245,241,232,.08);pointer-events:none}
  .screen-grid{position:absolute;top:168px;left:70px;right:70px;height:620px;z-index:2;display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .screen-grid .browser{height:100%;box-shadow:0 18px 44px rgba(0,0,0,.4),0 0 0 5px rgba(197,161,91,.04)}
  .screen-grid .browser img{height:calc(100% - 38px)}
  .grid-note{border:1px solid rgba(197,161,91,.35);border-radius:16px;padding:26px 28px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(160deg,rgba(197,161,91,.10),rgba(11,15,20,.35));box-shadow:inset 0 0 0 1px rgba(245,241,232,.04)}
  .grid-note .k{font-family:'Garamond',serif;font-style:italic;letter-spacing:.24em;text-transform:uppercase;color:#C5A15B;font-size:12px}
  .grid-note h2{font-family:'Cormorant',serif;font-size:36px;font-weight:600;line-height:1.02;margin-top:10px;color:#F5F1E8}
  .grid-note ul{list-style:none;display:flex;flex-direction:column;gap:7px}
  .grid-note li{display:flex;flex-direction:column;gap:2px;border-top:1px solid rgba(197,161,91,.18);padding-top:8px;font-family:'Garamond',serif;font-size:15px;color:#D9CFBC}
  .grid-note li span{font-family:'Garamond',serif;font-style:italic;font-size:13px;letter-spacing:.04em;color:#9B968C}
  .content{position:absolute;left:70px;right:70px;bottom:100px;z-index:3}
  .kicker{font-size:15px;margin-bottom:18px}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:74px;line-height:.98;letter-spacing:.005em;color:#F5F1E8;max-width:900px}
  .fa{font-size:34px;line-height:1.45;margin-top:12px}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:23px;line-height:1.5;color:#D9CFBC;max-width:900px;margin-top:22px}
  .rule{width:100%;margin:26px 0 20px}
  .meta{display:flex;gap:30px;flex-wrap:wrap;font-family:'Garamond',serif;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#9B968C}
  .meta b{font-weight:400;color:#C5A15B}
  .foot{position:absolute;left:70px;right:70px;bottom:54px;display:flex;justify-content:space-between;align-items:center;font-family:'Garamond',serif;font-size:13px;letter-spacing:.15em;text-transform:uppercase;color:#7D7568;z-index:4}
  .foot b{font-weight:400;color:#C5A15B}
</style></head><body><main class="poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="top"><div class="brand">${symbolSvg}</div><div class="index">${p.no}</div></div>
  ${screen}
  <div class="content">
    <div class="kicker">${esc(p.kicker)} · Page pattern</div>
    <h1>${esc(p.title)}</h1>
    <div class="fa">${esc(p.fa)}</div>
    <p class="lede">${esc(p.lede)}</p>
    <div class="rule"></div>
    <div class="meta"><span><b>${single ? 'Route' : 'Routes'}</b> ${esc(single ? shots[0].route : `${shots.length} pages`)}</span><span><b>Locale</b> fa · en</span><span><b>Render</b> static</span></div>
  </div>
  <div class="foot"><span><b>PERSIANA</b> · Heritage of Iran</span><span>MFC Atash</span></div>
</main></body></html>`;
};

const themePoster = (family, index) => {
  const c = family.modes.cinematic;
  const hex = [c.accent, c.secondary, c.tertiary, c.surface];
  const ornament = (ORNAMENTS[family.id] ?? ((a) => `<circle cx="300" cy="300" r="160" opacity=".6"/><circle cx="300" cy="300" r="90" opacity=".35"/>`))(c.accent, c.secondary);
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}${BASE}
  .poster{width:1080px;height:1440px;--accent:${c.accent};--accent2:${c.secondary};background:
    radial-gradient(ellipse at 50% 18%, color-mix(in srgb, ${c.accent} 26%, transparent) 0%, transparent 44%),
    radial-gradient(ellipse at 18% 70%, color-mix(in srgb, ${c.secondary} 20%, transparent) 0%, transparent 46%),
    linear-gradient(160deg, ${c.canvas} 0%, ${c.surface} 58%, ${c.canvas} 100%)}
  .top{position:absolute;top:64px;left:70px;right:70px;display:flex;align-items:flex-start;justify-content:space-between;z-index:4}
  .index{font-family:'Cormorant',serif;font-size:74px;line-height:1;color:rgba(245,241,232,.30);letter-spacing:.02em}
  .orb{position:absolute;top:176px;left:50%;transform:translateX(-50%);width:560px;height:560px;z-index:1;opacity:.95}
  .orb svg{width:100%;height:100%;display:block}
  .content{position:absolute;left:70px;right:70px;bottom:100px;z-index:3}
  .kicker{font-size:15px;margin-bottom:18px;color:${c.accent}}
  h1{font-family:'Cormorant',serif;font-weight:600;font-size:78px;line-height:.98;letter-spacing:.005em;color:${c.ink};max-width:920px}
  .fa{font-size:35px;line-height:1.45;margin-top:12px;color:${c.accent}}
  .lede{font-family:'Garamond',serif;font-style:italic;font-size:24px;line-height:1.5;color:color-mix(in srgb, ${c.ink} 82%, transparent);max-width:900px;margin-top:22px}
  .rule{width:100%;margin:26px 0 20px;background:linear-gradient(90deg,transparent,${c.accent} 12%,${c.ink} 50%,${c.accent} 88%,transparent)}
  .swatches{display:flex;gap:18px;flex-wrap:wrap;align-items:center}
  .sw{display:flex;align-items:center;gap:9px;font-family:'Garamond',serif;font-size:12px;letter-spacing:.12em;color:color-mix(in srgb, ${c.ink} 72%, transparent);text-transform:uppercase}
  .chip{width:26px;height:26px;border-radius:7px;border:1px solid rgba(245,241,232,.18);box-shadow:0 4px 12px rgba(0,0,0,.24)}
  .foot{position:absolute;left:70px;right:70px;bottom:54px;display:flex;justify-content:space-between;align-items:center;font-family:'Garamond',serif;font-size:13px;letter-spacing:.15em;text-transform:uppercase;color:color-mix(in srgb, ${c.ink} 56%, transparent);z-index:4}
  .foot b{font-weight:400;color:${c.accent}}
</style></head><body><main class="poster">
  <div class="frame"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <div class="top"><div class="brand">${symbolSvg}</div><div class="index">T·${String(index).padStart(2, '0')}</div></div>
  <div class="orb"><svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="none" stroke="${c.accent}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="300" cy="300" r="276" opacity=".22"/>
      <circle cx="300" cy="300" r="252" opacity=".12" stroke-dasharray="2 9"/>
      <g transform="translate(300 300) scale(1.24) translate(-300 -300)">${ornament}</g>
    </g>
  </svg></div>
  <div class="content">
    <div class="kicker">Theme family · ${String(index).padStart(2, '0')} / 12</div>
    <h1>${esc(family.en)}</h1>
    <div class="fa">${esc(family.fa)}</div>
    <p class="lede">${esc(THEME_NOTES[family.id] ?? 'A cinematic and editorial palette drawn from the Iranian plateau.')}</p>
    <div class="rule"></div>
    <div class="swatches">${hex.map((h) => `<span class="sw"><span class="chip" style="background:${h}"></span>${h}</span>`).join('')}</div>
  </div>
  <div class="foot"><span><b>PERSIANA</b> · Heritage of Iran</span><span>MFC Atash</span></div>
</main></body></html>`;
};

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
      let file = join(out, url);
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) file = join(out, url, 'index.html');
      if (!existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

await mkdir(pagesDir, { recursive: true });
await mkdir(themesDir, { recursive: true });
await mkdir(tmp, { recursive: true });

const server = await startServer();
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const shot = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, bypassCSP: true });
await shot.emulateMedia({ reducedMotion: 'reduce' });
await shot.addInitScript(() => {
  try { localStorage.clear(); } catch {}
});

const shotsByNo = new Map();
for (const p of PAGE_POSTERS) {
  const screens = p.screens ?? [{ path: p.path, route: p.route }];
  const captured = [];
  for (let i = 0; i < screens.length; i++) {
    const screen = screens[i];
    await shot.goto(`${base}/${screen.path}`, { waitUntil: 'load', timeout: 30000 });
    await shot.evaluate(() => document.fonts.ready);
    await shot.waitForTimeout(900);
    const file = join(tmp, `${p.no}-${i + 1}.jpg`);
    await shot.screenshot({ path: file, type: 'jpeg', quality: 88, animations: 'disabled' });
    captured.push({ ...screen, data: await readFile(file) });
  }
  shotsByNo.set(p.no, captured);
  console.log(`readme:posters:legacy → screenshot ${screens.map((s) => s.route).join(', ')}`);
}

const render = await browser.newPage({ viewport: { width: 1080, height: 1440 }, deviceScaleFactor: 1 });
const renderHtml = async (html, file) => {
  await render.setContent(html, { waitUntil: 'load' });
  await render.evaluate(() => document.fonts.ready);
  await render.screenshot({ path: file, type: 'png', animations: 'disabled' });
  console.log(`readme:posters:legacy → ${file.replace(root + '\\', '')}`);
};

for (const p of PAGE_POSTERS) {
  await renderHtml(pagePoster(p, shotsByNo.get(p.no)), join(pagesDir, `page-${p.no}.png`));
}

for (let i = 0; i < familySource.families.length; i++) {
  const family = familySource.families[i];
  await renderHtml(themePoster(family, i + 1), join(themesDir, `theme-${String(i + 1).padStart(2, '0')}.png`));
}

await browser.close();
server.close();
await rm(tmp, { recursive: true, force: true });
