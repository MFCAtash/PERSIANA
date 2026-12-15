#!/usr/bin/env node
/**
 * Right-sizes the committed brand mark so the LCP-critical logo is not an
 * 89 KB download for a 96–192 px emblem.
 *
 * The winged Faravahar is drawn at most 192 px wide (the design page stage);
 * the header is 96–112 px and the hero rosette 150 px. The committed
 * `persiana-faravahar.webp` is 880 px — 4.6× the largest use — and it is the
 * image React hoists into a `<link rel="preload" as="image">` on the homepage,
 * so on a slow link it competes with the real LCP image. This emits 240 px and
 * 480 px WebP renditions and leaves the 880 px original as the `sizes`-driven
 * 3×/4× source; `BrandMark` wires them through a `srcSet`.
 *
 *   node scripts/build-brand-mark.mjs        # writes into public/logo
 *
 * Deterministic and idempotent: re-running rewrites the same bytes, so it is
 * safe to run from `prebuild` and the working tree stays clean.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logoDir = join(web, 'public', 'logo');
const source = join(logoDir, 'persiana-faravahar.webp');

/** Display widths that actually occur, plus a 2× step for the design-page 192 px stage. */
const WIDTHS = [240, 480];

async function main() {
  if (!existsSync(source)) {
    console.warn(`build-brand-mark: ${source} missing — nothing to do`);
    return;
  }
  const input = await readFile(source);
  const meta = await sharp(input).metadata();
  if (!meta.width) throw new Error('build-brand-mark: source has no width');
  let wrote = 0;
  for (const width of WIDTHS) {
    if (width >= meta.width) continue; // never upscale
    const out = join(logoDir, `persiana-faravahar-${width}.webp`);
    const buf = await sharp(input)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 6 })
      .toBuffer();
    await writeFile(out, buf);
    console.log(`build-brand-mark: ${out.replace(web, '.')} — ${(buf.length / 1024).toFixed(1)} KB (${width}px)`);
    wrote += 1;
  }
  console.log(`build-brand-mark: ${wrote} rendition(s) from ${meta.width}×${meta.height} source`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
