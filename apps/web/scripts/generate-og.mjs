#!/usr/bin/env node
/* Build-time OG card generator. Self-hosted, no CDN, no tracking, no external image fetch.
   Usage: node scripts/generate-og.mjs <title> <locale> <out.png>
   Requires `sharp` (already present in the repo). Not run automatically; static
   og-fa/og-en PNGs remain the fallback. */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const title = process.argv[2] ?? 'میراث پارسی';
const locale = process.argv[3] === 'en' ? 'en' : 'fa';
const out = process.argv[4] ?? `apps/web/public/og/generated-${locale}.png`;

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(value, max = 64) {
  const text = String(value).trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const safeTitle = escapeXml(truncate(title));
const safeSub = locale === 'fa' ? 'میراث پارسی · میراث ایران' : 'PERSIANA · Heritage of Iran';
const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#101010"/>
  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="#C5A15B" stroke-width="2"/>
  <rect x="36" y="36" width="1128" height="558" fill="none" stroke="#C5A15B" stroke-width="1" opacity="0.6"/>
  <g transform="translate(600 190)" fill="none" stroke="#C5A15B" stroke-width="1.6" opacity="0.9">
    <path d="M0 -118 L22 -68 L76 -68 L33 -28 L50 24 L0 -6 L-50 24 L-33 -28 L-76 -68 L-22 -68 Z"/>
    <circle r="60" stroke="#3DB4BA" opacity="0.8"/>
    <circle r="8" fill="#C5A15B" stroke="none"/>
  </g>
  <text x="600" y="430" text-anchor="middle" fill="#F5F1E8" font-family="Amiri, serif" font-size="54" font-weight="700" direction="${locale === 'fa' ? 'rtl' : 'ltr'}">${safeTitle}</text>
  <path d="M220 470 H980" stroke="#C5A15B" stroke-width="2"/>
  <text x="600" y="540" text-anchor="middle" fill="#C5A15B" font-family="Gulzar, Amiri, serif" font-size="34">${escapeXml(safeSub)}</text>
  <text x="600" y="590" text-anchor="middle" fill="#F5F1E8" font-family="Amiri, serif" font-size="22" letter-spacing="2">PERSIANA · HAFT-EGHLIM</text>
</svg>`;

await mkdir(path.dirname(out), { recursive: true });
await sharp(Buffer.from(svg)).resize(1200, 630).png().toFile(out);
console.log(`og:generate -> ${out}`);
