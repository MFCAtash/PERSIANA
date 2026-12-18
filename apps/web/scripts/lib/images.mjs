// Responsive image pipeline (sharp): AVIF + WebP + JPEG at 240/480/720/960/1080/1280/1600 px (never upscaled) and a 16 px blur placeholder.
// Used by sync-assets.mjs; testable on its own (see docs/phase-3/README.md). Output names: <stem>-<w>.<ext>.
// 240 exists so the small UI chrome (the header mega-menu's ~120 px thumbnails, mini thumbs) can name a candidate
// that is actually near the display size, instead of the browser being forced up to the 480 step.
// 720 fills the gap between 480 and 960 for 2x phone cards (gallery tiles, carpet index covers, story cards) and
// 1080/1280 exist so a phone (Pixel 7: 412 px viewport, 16 px gutters -> 380 px x 2.625 = 997 px) and a
// 1366 desktop (the home showcase content box is 1104 px) can name a candidate near the display size instead
// of jumping 960 -> 1600; the works hero was downloading 1600 on phones and the showcase night frame 1600 on
// desktop for exactly this reason.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

export const WIDTHS = [240, 480, 720, 960, 1080, 1280, 1600];
export const DEFAULT_AVIF_QUALITY = 62;
// Floor for the adaptive size cap below: the encoder stops stepping the quality
// down once it reaches 24 even if the rendition is still above the byte budget.
const MIN_ADAPTIVE_AVIF_QUALITY = 24;
const ADAPTIVE_AVIF_QUALITY_STEP = 4;
const RASTER_RE = /\.(jpe?g|png|webp)$/i;
const FORMATS = [
  ['avif', (p, o) => p.avif({ quality: o.avifQuality, effort: 5 })],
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

/**
 * Encodes one AVIF rendition and, when `maxBytesPerWidth` is set, steps the
 * quality down until the file fits `renditionWidth * maxBytesPerWidth` bytes
 * (or the quality floor is reached). This keeps unusually detailed artwork —
 * e.g. royal portraits with dense brocade — inside the mobile slow-network
 * budget without over-compressing the rest of the set.
 */
async function encodeAvif(srcFile, renditionWidth, dest, quality, maxBytesPerWidth) {
  const pipeline = () => sharp(srcFile).rotate().resize({ width: renditionWidth, withoutEnlargement: true });
  if (!maxBytesPerWidth) {
    await pipeline().avif({ quality, effort: 5 }).toFile(dest);
    return;
  }
  const maxBytes = Math.round(renditionWidth * maxBytesPerWidth);
  let q = quality;
  for (;;) {
    const buf = await pipeline().avif({ quality: q, effort: 5 }).toBuffer();
    if (buf.length <= maxBytes || q <= MIN_ADAPTIVE_AVIF_QUALITY) {
      writeFileSync(dest, buf);
      return;
    }
    q = Math.max(MIN_ADAPTIVE_AVIF_QUALITY, q - ADAPTIVE_AVIF_QUALITY_STEP);
  }
}

/**
 * @param options.widths              ladder widths to emit (default WIDTHS)
 * @param options.avifQuality         AVIF quality 1-100 (default DEFAULT_AVIF_QUALITY); lower it only for
 *                                    unusually heavy sources (e.g. the dense antique map)
 * @param options.avifMaxBytesPerWidth optional adaptive cap in bytes per pixel of rendition width
 *                                    (e.g. 74 -> ~69 KB at 960 px); steps quality down from
 *                                    `avifQuality` to the floor until the AVIF rendition fits
 * @param options.force               re-encode even when the destination is newer than the source
 * @returns manifest entry { width, height, blur, variants: { avif: [{w,src,bytes}], webp: [...], jpeg: [...] } } — src relative to the work's media folder
 */
export async function processImage(
  srcFile,
  outDir,
  { widths = WIDTHS, avifQuality = DEFAULT_AVIF_QUALITY, avifMaxBytesPerWidth, force = false } = {},
) {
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
      if (force || !existsSync(dest) || statSync(dest).mtimeMs < srcTime) {
        if (ext === 'avif') await encodeAvif(srcFile, w, dest, avifQuality, avifMaxBytesPerWidth);
        else await enc(sharp(srcFile).rotate().resize({ width: w, withoutEnlargement: true }), { avifQuality }).toFile(dest);
      }
      variants[ext].push({ w, src: name, bytes: statSync(dest).size });
    }
  }
  const blurBuf = await sharp(srcFile).rotate().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { width, height, blur: `data:image/webp;base64,${blurBuf.toString('base64')}`, variants };
}

/**
 * Builds the responsive renditions for every raster image sitting directly in
 * `srcDir` into `outDir`, then writes `outDir/manifest.json` keyed by the
 * original file name. This is the generic form of what sync-assets.mjs does for
 * heritage media, reused for the royal archive and the homepage hero so those
 * viewers can ship AVIF/WebP srcsets instead of a single full-size JPEG.
 *
 * Idempotent: `processImage` only re-encodes a variant whose source is newer, so
 * `public/media` can be regenerated on every sync without churn.
 *
 * @returns the number of source images processed (0 when the directory is absent or empty).
 */
export async function buildMediaDir(srcDir, outDir, options = {}) {
  if (!existsSync(srcDir)) return 0;
  const files = readdirSync(srcDir, { withFileTypes: true })
    .filter((e) => e.isFile() && RASTER_RE.test(e.name))
    .map((e) => e.name);
  if (files.length === 0) return 0;
  mkdirSync(outDir, { recursive: true });
  const widths = options.widths ?? WIDTHS;
  const avifQuality = options.avifQuality ?? DEFAULT_AVIF_QUALITY;
  const avifMaxBytesPerWidth = options.avifMaxBytesPerWidth;
  // Remember which encoder settings produced this directory so a quality/ladder
  // change re-encodes the affected renditions instead of leaving stale files
  // that the mtime cache would skip. Directories written before this marker
  // existed were encoded with the default settings; anything else re-encodes once.
  const encoder = JSON.stringify(
    avifMaxBytesPerWidth ? { widths, avifQuality, avifMaxBytesPerWidth } : { widths, avifQuality },
  );
  const markerFile = join(outDir, '.encoder.json');
  const prevEncoder = existsSync(markerFile) ? readFileSync(markerFile, 'utf8') : null;
  const defaultEncoder = JSON.stringify({ widths: WIDTHS, avifQuality: DEFAULT_AVIF_QUALITY });
  const force = prevEncoder === null ? encoder !== defaultEncoder : prevEncoder !== encoder;
  writeFileSync(markerFile, encoder);
  const manifest = {};
  for (const name of files) {
    manifest[name] = await processImage(join(srcDir, name), outDir, { widths, avifQuality, avifMaxBytesPerWidth, force });
  }
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest));
  return files.length;
}
