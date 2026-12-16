#!/usr/bin/env node
/*
 * Per-article Open Graph cards (1200×630 PNG), one per listable article and locale.
 * Code-drawn in the same family as the royal and work cards: gradient, gold frame,
 * Faravahar mark, PERSIANA brand and the article title. No photographs, no external
 * fetch, no tracking.
 *
 *   node scripts/generate-journal-og.mjs
 *
 * Runs in `prebuild` after og:works and writes public/og/journal/**. The folder is
 * generated output and git-ignored; social platforms only ever see stable URLs.
 * Only articles that satisfy the site policy (published + verified + >= 1 source)
 * get a card, mirroring src/lib/journal-model.ts.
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
const journalDir = join(content, 'journal');
const outRoot = join(web, 'public', 'og', 'journal');
const fontRoot = join(repo, 'packages', 'fonts', 'src');

/* Fontconfig sees the repo fonts (Amiri, Gulzar, EB Garamond) before sharp/libvips loads. */
const fcDir = mkdtempSync(join(tmpdir(), 'persiana-og-journal-'));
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

const xml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Split a long title into at most two lines at word boundaries. */
function wrapTitle(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && next.length > maxChars && lines.length < 1) {
      lines.push(line);
      line = word;
    } else if (line && next.length > maxChars) {
      lines.push(`${line} …`);
      line = '';
      break;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length === 0) return [''];
  if (lines.length === 1 && lines[0].length > maxChars) return [`${lines[0].slice(0, maxChars - 1)}…`];
  return lines;
}

function card({ locale, title }) {
  const fa = locale === 'fa';
  const textX = fa ? 1096 : 104;
  const quietX = fa ? 282 : 918;
  const markX = fa ? 1014 : 76;
  const brandX = fa ? 104 : 1096;
  const brandAnchor = fa ? 'start' : 'end';
  const dir = fa ? 'rtl' : 'ltr';
  const lines = wrapTitle(title, fa ? 27 : 29);
  const titleSize = lines.length > 1 ? (fa ? 54 : 56) : fa ? 68 : 64;
  const titleStart = lines.length > 1 ? 322 : 368;
  const lineGap = Math.round(titleSize * 1.42);
  const titleSvg = lines
    .map(
      (line, i) =>
        `<text x="${textX}" y="${titleStart + i * lineGap}" text-anchor="start" fill="${CREAM}" font-family="${fa ? 'Amiri' : 'EB Garamond, Amiri'}, serif" font-weight="${fa ? 700 : 400}" font-size="${titleSize}" direction="${dir}">${xml(line)}</text>`,
    )
    .join('\n  ');
  const overline = fa ? 'مجلهٔ میراث' : 'PERSIANA JOURNAL';
  const tagline = fa ? 'روایت‌های میراث ایران' : 'STORIES OF IRAN’S HERITAGE';
  const brandFa = 'میراث پارسی';

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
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

  <text x="${quietX}" y="512" text-anchor="middle" fill="${GOLD}" fill-opacity="0.06" font-family="Amiri" font-weight="700" font-size="380" direction="${dir}">${xml(fa ? 'م' : 'J')}</text>

  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="${GOLD}" stroke-width="2"/>
  <rect x="36" y="36" width="1128" height="558" fill="none" stroke="${GOLD}" stroke-width="1" stroke-opacity="0.55"/>
  <path d="${fa ? 'M60 60 H250' : 'M950 60 H1140'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>
  <path d="${fa ? 'M950 570 H1140' : 'M60 570 H250'}" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.45"/>

  <svg x="${markX}" y="58" width="110" height="110" viewBox="0 0 128 128">${symbolInner}</svg>

  <text x="${brandX}" y="92" text-anchor="${brandAnchor}" fill="${GOLD}" font-family="EB Garamond, Amiri, serif" font-size="22" letter-spacing="7">PERSIANA</text>
  <text x="${brandX}" y="126" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.55" font-family="Amiri, serif" font-size="20" direction="ltr">${xml(brandFa)}</text>

  <text x="${textX}" y="238" text-anchor="start" fill="${GOLD}" font-family="Amiri, EB Garamond, serif" font-size="${fa ? 28 : 24}" letter-spacing="${fa ? 0 : 3}" direction="${dir}">${xml(overline)}</text>
  ${titleSvg}
  <rect x="${fa ? 936 : 104}" y="${titleStart + lineGap + 8}" width="160" height="2" fill="url(#rule)" transform="${fa ? 'translate(160 0) scale(-1 1)' : ''}"/>

  <text x="${textX}" y="582" text-anchor="start" fill="${CREAM}" fill-opacity="0.42" font-family="Amiri, EB Garamond, serif" font-size="18" letter-spacing="${fa ? 0 : 4}" direction="${dir}">${xml(tagline)}</text>
  <text x="${brandX}" y="582" text-anchor="${brandAnchor}" fill="${CREAM}" fill-opacity="0.3" font-family="EB Garamond, Amiri, serif" font-size="16" letter-spacing="3">PERSIANA · HAFT-EGHLIM</text>
</svg>`;
}

function frontmatter(text) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return null;
  try {
    return parse(m[1]);
  } catch {
    return null;
  }
}

async function readArticles() {
  const entries = await readdir(journalDir, { withFileTypes: true });
  const rows = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    for (const locale of ['fa', 'en']) {
      const file = join(journalDir, entry.name, `${locale}.mdx`);
      try {
        const fm = frontmatter(await readFile(file, 'utf8'));
        if (!fm || fm.slug !== entry.name || fm.locale !== locale) continue;
        if (fm.status !== 'published' || fm.verified !== true) continue;
        if (!Array.isArray(fm.sources) || fm.sources.length === 0) continue;
        rows.push({ slug: entry.name, locale, title: String(fm.title ?? entry.name) });
      } catch {
        /* no article file for this locale */
      }
    }
  }
  return rows.sort((a, b) => a.slug.localeCompare(b.slug) || a.locale.localeCompare(b.locale));
}

async function render(svg, out) {
  await mkdir(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: false }).toFile(out);
}

const started = Date.now();
const rows = await readArticles();
let count = 0;
for (const row of rows) {
  const out = join(outRoot, `${row.slug}-${row.locale}.png`);
  await render(card(row), out);
  count++;
}
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`og:journal ${rows.length} article page(s) -> ${count} cards -> public/og/journal (${seconds}s)`);
