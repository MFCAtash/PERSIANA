#!/usr/bin/env node
/* Rasterize the brand favicon/app-icon PNGs and favicon.ico from
   design/brand/favicon/_src/*.svg. Uses `sharp` (already in the repo), so the
   brand source no longer depends on a Python Playwright install. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, 'favicon', '_src');
const out = path.join(root, 'favicon');

const JOBS = [
  ['tile-rounded.svg', 'favicon-16.png', 16],
  ['tile-rounded.svg', 'favicon-32.png', 32],
  ['tile-rounded.svg', 'favicon-48.png', 48],
  ['tile-full.svg', 'apple-touch-icon.png', 180],
  ['tile-full.svg', 'icon-192.png', 192],
  ['tile-full.svg', 'icon-512.png', 512],
  ['tile-maskable.svg', 'icon-maskable-512.png', 512],
];

for (const [file, name, size] of JOBS) {
  const svg = await readFile(path.join(src, file));
  const png = await sharp(svg, { density: Math.max(72, Math.ceil((size / 120) * 72)) })
    .resize(size, size)
    .png()
    .toBuffer();
  await writeFile(path.join(out, name), png);
}

/* ICO with 16/32/48 PNG payloads. */
const sizes = [16, 32, 48];
const payloads = await Promise.all(
  sizes.map((s) =>
    sharp(path.join(out, `favicon-${s}.png`))
      .resize(s, s)
      .png()
      .toBuffer(),
  ),
);
const HEADER = 6;
const ENTRY = 16;
let offset = HEADER + ENTRY * sizes.length;
const header = Buffer.alloc(HEADER);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // icon
header.writeUInt16LE(sizes.length, 4);
const entries = sizes.map((s, i) => {
  const e = Buffer.alloc(ENTRY);
  e.writeUInt8(s === 256 ? 0 : s, 0);
  e.writeUInt8(s === 256 ? 0 : s, 1);
  e.writeUInt8(0, 2); // palette
  e.writeUInt8(0, 3); // reserved
  e.writeUInt16LE(1, 4); // planes
  e.writeUInt16LE(32, 6); // bpp
  e.writeUInt32LE(payloads[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += payloads[i].length;
  return e;
});
await writeFile(path.join(out, 'favicon.ico'), Buffer.concat([header, ...entries, ...payloads]));

console.log('rasterized', JOBS.map((j) => j[1]).join(', '), '+ favicon.ico');
