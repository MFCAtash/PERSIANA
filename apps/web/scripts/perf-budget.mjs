#!/usr/bin/env node
// Measures the weight of key pages in the static export (apps/web/out) against perf-budget.json.
//   node scripts/perf-budget.mjs [--write]    --write also writes docs/phase-3/perf-report.md
// Counts what the browser must download for first render: HTML, <script src>, <link rel=stylesheet>, preloaded fonts, hero image.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.PERF_OUT_DIR ? resolve(process.env.PERF_OUT_DIR) : join(web, 'out');
const cfg = JSON.parse(readFileSync(join(web, 'perf-budget.json'), 'utf8'));
const kb = (n) => Math.round((n / 1024) * 10) / 10;
const gz = (buf) => gzipSync(buf).length;
const local = (u) => (u.startsWith('/') && !u.startsWith('//') ? u.split('?')[0] : null);
const read = (u) => { const p = join(OUT, decodeURIComponent(u)); return existsSync(p) ? readFileSync(p) : null; };

function measure(pagePath) {
  const file = join(OUT, pagePath, 'index.html');
  if (!existsSync(file)) return { page: pagePath, missing: true };
  const html = readFileSync(file);
  const text = html.toString('utf8');
  const attr = (tag, name) => [...text.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'g'))].map((m) => ({ tag: m[0], v: new RegExp(`${name}="([^"]+)"`).exec(m[0])?.[1] }));
  let js = 0, jsLegacy = 0, css = 0, font = 0, hero = 0, preloadImage = 0;
  const countedFonts = new Set(); // React emits duplicate <link rel=preload> tags for one font; the browser downloads it once
  for (const { tag, v } of attr('script', 'src')) {
    const u = v && local(v); const b = u && read(u); if (!b) continue;
    // `nomodule` is the legacy fallback bundle (core-js polyfills). Browsers that
    // support ES modules — i.e. every browser this site targets: Chrome/Edge/
    // Firefox 111+, Safari 16.4+ — never request it, so it is not part of
    // first-render transfer weight. Counted separately as `jsLegacy`.
    if (/\bnomodule\b/i.test(tag)) jsLegacy += gz(b); else js += gz(b);
  }
  for (const { tag, v } of attr('link', 'href')) {
    const u = v && local(v);
    // A preloaded image is on the critical path even if it is not the hero: React
    // hoists the first server-rendered <img> into `<link rel="preload" as="image">`
    // (the brand mark), and that file used to slip past this report entirely. React
    // emits `imageSrcSet`/`imageSizes` (not `href`) when the <img> has a srcset, so
    // resolve the candidate a 2× screen would select — a real upper bound, and a
    // regression to one fat file (no srcset) is then caught.
    if (/rel="preload"/.test(tag) && /as="image"/.test(tag) && !/\bfetchpriority="low"/i.test(tag)) {
      const set = /imageSrcSet="([^"]+)"/i.exec(tag)?.[1] ?? /imagesrcset="([^"]+)"/i.exec(tag)?.[1];
      const sizes = /imageSizes="([^"]+)"/i.exec(tag)?.[1] ?? /imagesizes="([^"]+)"/i.exec(tag)?.[1];
      let chosen;
      if (set) {
        const cands = set.split(',').map((s) => { const [src, w] = s.trim().split(/\s+/); return { src, w: Number(String(w ?? '').replace('w', '')) || 0 }; }).filter((c) => c.src && c.w);
        const px = sizes ? [...sizes.matchAll(/(\d+)px/gi)] : [];
        const base = px.length ? Number(px[px.length - 1][1]) : 0; // last length = the default branch (media-query breakpoints come first)
        if (base) {
          const target = base * 2;
          chosen = cands.filter((c) => c.w >= target).sort((a, b) => a.w - b.w)[0] ?? [...cands].sort((a, b) => b.w - a.w)[0];
        } else {
          chosen = [...cands].sort((a, b) => b.w - a.w)[0];
        }
      }
      const imgU = chosen ? local(chosen.src) : u;
      const b = imgU && read(imgU);
      if (b && b.length > preloadImage) preloadImage = b.length;
    }
    if (!u) continue;
    if (/rel="stylesheet"/.test(tag)) { const b = read(u); if (b) css += gz(b); }
    if (/rel="preload"/.test(tag) && /as="font"/.test(tag) && !countedFonts.has(u)) { countedFonts.add(u); const b = read(u); if (b) font += b.length; } // fonts are already compressed (woff/woff2)
  }
  const pic = /<picture>([\s\S]*?)<\/picture>/.exec(text)?.[1] ?? '';
  for (const type of ['avif', 'webp']) {
    const set = new RegExp(`<source[^>]*type="image/${type}"[^>]*srcSet="([^"]+)"`, 'i').exec(pic)?.[1] ?? new RegExp(`<source[^>]*srcSet="([^"]+)"[^>]*type="image/${type}"`, 'i').exec(pic)?.[1];
    if (set) { const first = set.split(',').map((s) => s.trim().split(' ')[0])[0]; const b = first && read(first); if (b) { hero = b.length; break; } }
  }
  if (!hero) { const src = /<img[^>]*\ssrc="([^"]+)"/.exec(pic)?.[1]; const b = src && local(src) && read(src); if (b) hero = b.length; }
  return { page: pagePath, html: gz(html), js, jsLegacy, css, font, hero, preloadImage };
}

const rows = cfg.pages.map(measure);
const B = cfg.budgets;
let bad = 0;
const lines = rows.map((r) => {
  if (r.missing) { bad++; return `✘ ${r.page}  (not found in ${OUT})`; }
  const checks = [['JS', kb(r.js), B.js_gz_kb], ['CSS', kb(r.css), B.css_gz_kb], ['HTML', kb(r.html), B.html_gz_kb], ['fonts', kb(r.font), B.font_preload_kb], ['hero', kb(r.hero), B.hero_mobile_kb], ['preload img', kb(r.preloadImage), B.image_preload_kb]];
  const fails = checks.filter(([, v, max]) => v > max);
  bad += fails.length;
  return `${fails.length ? '✘' : '✔'} ${r.page.padEnd(26)} ${checks.map(([n, v, m]) => `${n} ${v}/${m}KB`).join('  ')}`;
});
console.log(lines.join('\n'));
const legacyMax = Math.max(0, ...rows.filter((r) => !r.missing).map((r) => r.jsLegacy));
if (legacyMax) console.log(`(excluded from JS: ${kb(legacyMax)}KB gz legacy nomodule polyfills — not downloaded by any supported browser)`);
console.log(bad ? `PERF BUDGET FAIL (${bad})` : 'PERF BUDGET PASS');

if (process.argv.includes('--write')) {
  const dir = resolve(web, '..', '..', 'docs', 'phase-3'); mkdirSync(dir, { recursive: true });
  const md = ['# Performance budget report (generated)', '', `Date: ${new Date().toISOString().slice(0, 10)} · source: apps/web/out · budgets: apps/web/perf-budget.json`, '',
    '| Page | HTML gz | JS gz | CSS gz | Font preload | Hero (mobile) | Preload image |', '|---|---|---|---|---|---|---|',
    ...rows.map((r) => (r.missing ? `| ${r.page} | — | — | — | — | — | — |` : `| ${r.page} | ${kb(r.html)} | ${kb(r.js)} | ${kb(r.css)} | ${kb(r.font)} | ${kb(r.hero)} | ${kb(r.preloadImage)} |`)),
    `| **Budget (KB)** | ${B.html_gz_kb} | ${B.js_gz_kb} | ${B.css_gz_kb} | ${B.font_preload_kb} | ${B.hero_mobile_kb} | ${B.image_preload_kb} |`, '', bad ? `**FAIL: ${bad} check(s) over budget.**` : '**PASS.**', '',
    'Lighthouse (LCP/CLS/TBT) is measured by `lhci` in CI (lighthouserc.*.json); this report covers transfer weight only.', ''].join('\n');
  writeFileSync(join(dir, 'perf-report.md'), md);
}
process.exit(bad ? 1 : 0);
