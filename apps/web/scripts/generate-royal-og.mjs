#!/usr/bin/env node
/*
 * Per-entity Open Graph cards for kings and governments (1200×630 PNG).
 * Code-drawn: gradient, gold frame, Faravahar mark, Persian and Latin names.
 * No photographs, no external fetch, no tracking. Same self-hosted fonts as the site.
 *
 *   node scripts/generate-royal-og.mjs
 *
 * Runs in `prebuild` (after sync-assets) and writes public/og/royal/**. The folder is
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
const outRoot = join(web, 'public', 'og', 'royal');
const fontRoot = join(repo, 'packages', 'fonts', 'src');

/* Fontconfig sees the repo fonts (Amiri, Gulzar, EB Garamond) before sharp/libvips loads. */
const fcDir = mkdtempSync(join(tmpdir(), 'persiana-og-'));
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
function sizeFor(text, sizes) {
  const n = [...text].length;
  return n <= sizes[0][0] ? sizes[0][1] : n <= sizes[1][0] ? sizes[1][1] : n <= sizes[2][0] ? sizes[2][1] : sizes[3][1];
}

/**
 * One card. `kind` only changes the overline wording; the layout is mirrored for Persian.
 * The reading side is right for fa and left for en; the monogram sits on the quiet side.
 */
function card({ locale, name, altName, meta, overline, span, kind }) {
  const fa = locale === 'fa';
  const nameX = fa ? 1096 : 104;
  const anchor = 'start';
  const dir = fa ? 'rtl' : 'ltr';
  const quietX = fa ? 282 : 918;
  const markX = fa ? 1014 : 76;
  const title = trim(name, 34);
  const titleSize = fa ? sizeFor(title, [[14, 100], [20, 84], [28, 68], [99, 56]]) : sizeFor(title, [[16, 88], [24, 72], [32, 58], [99, 48]]);
  const subSize = fa ? 40 : 36;
  const monogram = trim(pick(meta.monogram, [...name][0] ?? 'پ'), 2);
  const secondary = trim(altName, 48);
  const tagline = kind === 'king' ? (fa ? 'پادشاه ایران' : 'KING OF PERSIA') : (fa ? 'حکومت ایران' : 'GOVERNMENT OF IRAN');
  // Brand lives on the quiet side, the local-language tagline on the reading side.
  const brandX = fa ? 104 : 1096;
  const brandAnchor = fa ? 'start' : 'end';
  const tagX = nameX;
  const tagAnchor = 'start';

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

  <text x="${quietX}" y="505" text-anchor="middle" fill="${GOLD}" fill-opacity="0.07" font-family="Amiri" font-weight="700" font-size="430" direction="${fa ? 'rtl' : 'ltr'}">${xml(monogram)}</text>

  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="${GOLD}" stroke-width="2"/>
  <rect x="36" y="36" width="1128" height="558" fill="none" stroke="${GOLD}" stroke-width="1" stroke-opacity="0.55"/>
  <path d="${fa ? 'M60 60 H250' : 'M950 60 H1140'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>
  <path d="${fa ? 'M950 570 H1140' : 'M60 570 H250'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>

  <svg x="${markX}" y="58" width="110" height="110" viewBox="0 0 128 128">${symbolInner}</svg>

  <text x="${brandX}" y="92" text-anchor="${brandAnchor}" fill="${GOLD}" font-family="EB Garamond, Amiri, serif" font-size="22" letter-spacing="7">PERSIANA</text>
  <text x="${brandX}" y="126" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.55" font-family="Amiri, serif" font-size="20" direction="ltr">میراث پارسی</text>

  <text x="${nameX}" y="252" text-anchor="${anchor}" fill="${GOLD}" font-family="Amiri, EB Garamond, serif" font-size="${fa ? 28 : 24}" letter-spacing="${fa ? 0 : 3}" direction="${dir}">${xml(trim(overline, 64))}</text>
  <text x="${nameX}" y="${fa ? 374 : 366}" text-anchor="${anchor}" fill="${CREAM}" font-family="${fa ? 'Amiri' : 'EB Garamond, Amiri'}, serif" font-weight="${fa ? 700 : 400}" font-size="${titleSize}" direction="${dir}">${xml(title)}</text>
  <text x="${nameX}" y="${fa ? 444 : 438}" text-anchor="${anchor}" fill="${GOLD}" font-family="Amiri, EB Garamond, serif" font-size="${subSize}" direction="${dir}">${xml(trim(span, 52))}</text>
  <rect x="${fa ? 936 : 104}" y="472" width="160" height="2" fill="url(#rule)" transform="${fa ? `translate(160 0) scale(-1 1)` : ''}"/>
  <text x="${nameX}" y="526" text-anchor="end" fill="${CREAM}" fill-opacity="0.62" font-family="${fa ? 'EB Garamond, Amiri' : 'Amiri'}, serif" font-size="${fa ? 30 : 26}" direction="${fa ? 'ltr' : 'rtl'}">${xml(secondary)}</text>

  <text x="${tagX}" y="582" text-anchor="${tagAnchor}" fill="${CREAM}" fill-opacity="0.42" font-family="Amiri, EB Garamond, serif" font-size="18" letter-spacing="${fa ? 0 : 4}" direction="${dir}">${xml(tagline)}</text>
  <text x="${brandX}" y="582" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.3" font-family="EB Garamond, Amiri, serif" font-size="16" letter-spacing="3">PERSIANA · HAFT-EGHLIM</text>
</svg>`;
  return svg;
}

async function render(svg, out) {
  await mkdir(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: false }).toFile(out);
}

async function readMeta(kind) {
  const base = join(content, kind === 'king' ? 'kings' : 'empires');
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
  return rows.sort((a, b) => a.meta.order - b.meta.order);
}

function cardFor(locale, kind, { meta }) {
  const fa = locale === 'fa';
  if (kind === 'king') {
    const name = pick(fa ? meta.name_fa : meta.name_en, meta.name_fa);
    const altName = pick(fa ? meta.name_en : meta.name_fa, meta.name_fa);
    const overline = [fa ? 'پادشاه ایران' : 'KING OF PERSIA', pick(fa ? meta.dynasty_fa : meta.dynasty_en)].filter(Boolean).join(' · ');
    const span = pick(fa ? meta.reign_fa : meta.reign_en);
    return card({ locale, kind, name, altName, meta, overline, span });
  }
  const name = pick(fa ? meta.name_fa : meta.name_en, meta.name_fa);
  const altName = pick(fa ? meta.name_en : meta.name_fa, meta.name_fa);
  const overline = [pick(fa ? meta.type_fa : meta.type_en), pick(fa ? meta.era_fa : meta.era_en)].filter(Boolean).join(' · ');
  const span = pick(fa ? meta.span_fa : meta.span_en);
  return card({ locale, kind, name, altName, meta, overline, span });
}

const started = Date.now();
let count = 0;
for (const kind of ['king', 'empire']) {
  const rows = await readMeta(kind);
  for (const locale of ['fa', 'en']) {
    for (const row of rows) {
      const out = join(outRoot, `${kind}s`, `${row.slug}-${locale}.png`);
      await render(cardFor(locale, kind, row), out);
      count++;
    }
  }
  console.log(`og:royal ${kind}s: ${rows.length} × 2 locales`);
}
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`og:royal ${count} cards -> public/og/royal (${seconds}s)`);
