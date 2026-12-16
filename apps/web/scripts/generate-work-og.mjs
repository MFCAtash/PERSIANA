#!/usr/bin/env node
/*
 * Per-work Open Graph cards (1200×630 PNG), one per work and locale.
 * Code-drawn in the same family as the royal cards: gradient, gold frame, Faravahar
 * mark, Persian and Latin names. No photographs, no external fetch, no tracking.
 *
 *   node scripts/generate-work-og.mjs
 *
 * Runs in `prebuild` after sync-assets and writes public/og/works/**. The folder is
 * generated output and git-ignored; social platforms only ever see stable URLs.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(web, '..', '..');
const content = process.env.PERSIANA_CONTENT_DIR ? resolve(process.env.PERSIANA_CONTENT_DIR) : join(repo, 'content');
const outRoot = join(web, 'public', 'og', 'works');
const fontRoot = join(repo, 'packages', 'fonts', 'src');

/* Fontconfig sees the repo fonts (Amiri, Gulzar, EB Garamond) before sharp/libvips loads. */
const fcDir = mkdtempSync(join(tmpdir(), 'persiana-og-works-'));
const fcCache = join(fcDir, 'cache');
mkdirSync(fcCache, { recursive: true });
const dirXml = (name) => `  <dir>${join(fontRoot, name).replaceAll('\\', '/')}</dir>`;
writeFileSync(
  join(fcDir, 'fonts.conf'),
  `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n${['Amiri', 'Gulzar', 'EBGaramond'].map(dirXml).join('\n')}\n  <cachedir>${fcCache.replaceAll('\\', '/')}</cachedir>\n</fontconfig>\n`,
);
process.env.FONTCONFIG_FILE = join(fcDir, 'fonts.conf');
const sharp = (await import('sharp')).default;

const GOLD = '#C5A15B';
const CREAM = '#F5F1E8';
const TEAL = '#3DB4BA';
const BG_DARK = '#0B0A08';
const BG_MID = '#241D12';

const symbolSvg = readFileSync(join(repo, 'design', 'brand', 'logo', 'persiana-symbol-on-dark.svg'), 'utf8');
const symbolInner = symbolSvg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const YAML = (file) => parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const xml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const pick = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
const trim = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const faDigits = (value) => String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
function sizeFor(text, sizes) {
  const n = [...text].length;
  return n <= sizes[0][0] ? sizes[0][1] : n <= sizes[1][0] ? sizes[1][1] : n <= sizes[2][0] ? sizes[2][1] : sizes[3][1];
}

const CATEGORY = {
  cultural: { fa: 'فرهنگی', en: 'Cultural' },
  natural: { fa: 'طبیعی', en: 'Natural' },
  intangible: { fa: 'ناملموس', en: 'Intangible' },
  tentative: { fa: 'فهرست پیشنهادی', en: 'Tentative' },
};

const OVERLINE = {
  fa: (category) => `میراث جهانی ایران · ${CATEGORY[category]?.fa ?? CATEGORY.cultural.fa}`,
  en: (category) => `WORLD HERITAGE OF IRAN · ${(CATEGORY[category]?.en ?? CATEGORY.cultural.en).toUpperCase()}`,
};

/**
 * One work card. The reading side is right for fa and left for en; the monogram sits
 * on the quiet side, exactly like the royal cards.
 */
function card({ locale, name, altName, span, category, monogram }) {
  const fa = locale === 'fa';
  const nameX = fa ? 1096 : 104;
  const quietX = fa ? 282 : 918;
  const markX = fa ? 1014 : 76;
  const brandX = fa ? 104 : 1096;
  const brandAnchor = fa ? 'start' : 'end';
  const dir = fa ? 'rtl' : 'ltr';
  const title = trim(name, 44);
  const titleSize = fa ? sizeFor(title, [[14, 96], [20, 82], [28, 66], [44, 54]]) : sizeFor(title, [[18, 84], [28, 68], [36, 54], [44, 46]]);
  const subSize = fa ? 34 : 30;
  const secondary = trim(altName, 48);
  const overline = trim(OVERLINE[locale](category), 64);
  const tagline = fa ? 'میراث جهانی ایران' : 'WORLD HERITAGE OF IRAN';

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="78%">
      <stop offset="0" stop-color="${BG_MID}"/>
      <stop offset="0.55" stop-color="#14110C"/>
      <stop offset="1" stop-color="${BG_DARK}"/>
    </radialGradient>
    <linearGradient id="halo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${GOLD}" stop-opacity="0.16"/>
      <stop offset="1" stop-color="${TEAL}" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${GOLD}"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="${quietX}" cy="330" r="300" fill="url(#halo)"/>
  <rect x="140" y="140" width="920" height="420" fill="none" stroke="${GOLD}" stroke-opacity="0.05"/>

  <text x="${quietX}" y="505" text-anchor="middle" fill="${GOLD}" fill-opacity="0.07" font-family="Amiri" font-weight="700" font-size="430" direction="${dir}">${xml(monogram)}</text>

  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="${GOLD}" stroke-width="2"/>
  <rect x="36" y="36" width="1128" height="558" fill="none" stroke="${GOLD}" stroke-width="1" stroke-opacity="0.55"/>
  <path d="${fa ? 'M60 60 H250' : 'M950 60 H1140'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>
  <path d="${fa ? 'M950 570 H1140' : 'M60 570 H250'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>

  <svg x="${markX}" y="58" width="110" height="110" viewBox="0 0 128 128">${symbolInner}</svg>

  <text x="${brandX}" y="92" text-anchor="${brandAnchor}" fill="${GOLD}" font-family="EB Garamond, Amiri, serif" font-size="22" letter-spacing="7">PERSIANA</text>
  <text x="${brandX}" y="126" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.55" font-family="Amiri, serif" font-size="20" direction="ltr">میراث پارسی</text>

  <text x="${nameX}" y="252" text-anchor="start" fill="${GOLD}" font-family="Amiri, EB Garamond, serif" font-size="${fa ? 28 : 24}" letter-spacing="${fa ? 0 : 3}" direction="${dir}">${xml(overline)}</text>
  <text x="${nameX}" y="${fa ? 374 : 366}" text-anchor="start" fill="${CREAM}" font-family="${fa ? 'Amiri' : 'EB Garamond, Amiri'}, serif" font-weight="${fa ? 700 : 400}" font-size="${titleSize}" direction="${dir}">${xml(title)}</text>
  <text x="${nameX}" y="${fa ? 444 : 438}" text-anchor="start" fill="${GOLD}" font-family="Amiri, EB Garamond, serif" font-size="${subSize}" direction="${dir}">${xml(trim(span, 52))}</text>
  <rect x="${fa ? 936 : 104}" y="472" width="160" height="2" fill="url(#rule)" transform="${fa ? 'translate(160 0) scale(-1 1)' : ''}"/>
  <text x="${nameX}" y="526" text-anchor="end" fill="${CREAM}" fill-opacity="0.62" font-family="${fa ? 'EB Garamond, Amiri' : 'Amiri'}, serif" font-size="${fa ? 30 : 26}" direction="${fa ? 'ltr' : 'rtl'}">${xml(secondary)}</text>

  <text x="${nameX}" y="582" text-anchor="start" fill="${CREAM}" fill-opacity="0.42" font-family="Amiri, EB Garamond, serif" font-size="18" letter-spacing="${fa ? 0 : 4}" direction="${dir}">${xml(tagline)}</text>
  <text x="${brandX}" y="582" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.3" font-family="EB Garamond, Amiri, serif" font-size="16" letter-spacing="3">PERSIANA — HAFT-EGHLIM</text>
</svg>`;
  return svg;
}

async function render(svg, out) {
  await mkdir(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: false }).toFile(out);
}

async function readWorks() {
  const base = join(content, 'heritage');
  const entries = await readdir(base, { withFileTypes: true });
  const rows = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const file = join(base, entry.name, 'meta.yaml');
    try {
      await readFile(file);
      rows.push({ slug: entry.name, meta: YAML(file) });
    } catch {
      /* a folder without meta.yaml is not a record */
    }
  }
  return rows.sort((a, b) => (a.meta.intake_order ?? 999) - (b.meta.intake_order ?? 999));
}

function fieldsFor(locale, { slug, meta }) {
  const fa = locale === 'fa';
  const name = pick(fa ? meta.name_fa : meta.name_en, meta.name_fa);
  const altName = pick(fa ? meta.name_en : meta.name_fa, meta.name_fa);
  const province = pick(meta.province);
  const year = meta.unesco_year ? fa ? faDigits(meta.unesco_year) : String(meta.unesco_year) : '';
  const span = fa
    ? [province, year ? `ثبت جهانی ${year}` : ''].filter(Boolean).join(' · ')
    : [year ? `Inscribed ${year}` : '', pick(meta.category) ? (CATEGORY[meta.category]?.en ?? '') : ''].filter(Boolean).join(' · ');
  const glyph = fa ? [...name][0] ?? '—' : name.trim().charAt(0).toUpperCase() || '—';
  return { slug, meta, name, altName, span, category: meta.category ?? 'cultural', monogram: glyph };
}

const started = Date.now();
const rows = await readWorks();
let count = 0;
for (const locale of ['fa', 'en']) {
  for (const row of rows) {
    const out = join(outRoot, `${row.slug}-${locale}.png`);
    await render(card({ locale, ...fieldsFor(locale, row) }), out);
    count++;
  }
}
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`og:works ${rows.length} works × 2 locales = ${count} cards -> public/og/works (${seconds}s)`);
