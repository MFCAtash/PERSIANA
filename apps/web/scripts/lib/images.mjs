// Responsive image pipeline (sharp): AVIF + WebP + JPEG at 480/960/1600 px (never upscaled) and a 16 px blur placeholder.
// Used by sync-assets.mjs; testable on its own (see docs/phase-3/README.md). Output names: <stem>-<w>.<ext>.
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

export const WIDTHS = [480, 960, 1600];
const FORMATS = [
  ['avif', (p) => p.avif({ quality: 62, effort: 5 })],
  ['webp', (p) => p.webp({ quality: 84 })],
  ['jpeg', (p) => p.jpeg({ quality: 86, mozjpeg: true, progressive: true })],
];

/** widths to emit for a source of `srcWidth` px: the standard ones that fit, plus the original width if it is between steps */
export function widthsFor(srcWidth, widths = WIDTHS) {
  const fit = widths.filter((w) => w <= srcWidth);
  if (fit.length === 0) return [srcWidth];
  const top = fit[fit.length - 1];
  return srcWidth >= top * 1.15 ? [...fit, srcWidth] : fit; // keep the original size when it is clearly larger than the last step
}

/** @returns manifest entry { width, height, blur, variants: { avif: [{w,src,bytes}], webp: [...], jpeg: [...] } } — src relative to the work's media folder */
export async function processImage(srcFile, outDir, { widths = WIDTHS } = {}) {
  mkdirSync(outDir, { recursive: true });
  const stem = parse(srcFile).name;
  const meta = await sharp(srcFile).rotate().metadata();
  const { width, height } = meta;
  if (!width || !height) throw new Error(`cannot read dimensions: ${srcFile}`);
  const srcTime = statSync(srcFile).mtimeMs;
  const variants = { avif: [], webp: [], jpeg: [] };
  for (const w of widthsFor(width, widths)) {
    for (const [ext, enc] of FORMATS) {
      const name = `${stem}-${w}.${ext === 'jpeg' ? 'jpg' : ext}`;
      const dest = join(outDir, name);
      if (!existsSync(dest) || statSync(dest).mtimeMs < srcTime) {
        await enc(sharp(srcFile).rotate().resize({ width: w, withoutEnlargement: true })).toFile(dest);
      }
      variants[ext].push({ w, src: name, bytes: statSync(dest).size });
    }
  }
  const blurBuf = await sharp(srcFile).rotate().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { width, height, blur: `data:image/webp;base64,${blurBuf.toString('base64')}`, variants };
}
