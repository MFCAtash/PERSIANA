/**
 * Builds the cinematic showcase image bundle.
 *
 * Usage:
 *   node scripts/build-showcase-media.mjs [--src "C:/path/to/source/folder"]
 *
 * Sources are the twelve editor photographs, stored as
 * content/media-originals/showcase/<id>.jpg (that directory is git-ignored;
 * the built renditions are what the site consumes). Each frame is rendered to
 * AVIF + WebP + JPEG at every width up to its native width (480 / 720 / 960 /
 * 1080 for the current 1080 px sources; a future 4K original automatically
 * unlocks 1280 / 1600 / 1920 because larger widths are only skipped when they
 * would enlarge the source).
 *
 * Output lands in apps/web/media/showcase/; sync-assets.mjs copies that folder
 * into the static site under /media/showcase/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argSrc = process.argv.indexOf('--src');
const srcDir = argSrc >= 0 ? path.resolve(process.argv[argSrc + 1]) : path.join(root, 'content', 'media-originals', 'showcase');
const outDir = path.join(root, 'apps', 'web', 'media', 'showcase');

/**
 * The editorial frames. `id` maps to `<id>.jpg` in srcDir.
 */
const FRAMES = [
  { id: 'persepolis-gate-sky' },
  { id: 'naqsh-dusk-reflection' },
  { id: 'lotfollah-gold-dome' },
  { id: 'stained-glass-carpet' },
  { id: 'naqsh-day-panorama' },
  { id: 'lotfollah-blue-dome' },
  { id: 'lotfollah-warm-dome' },
  { id: 'naqsh-rostam-sunset' },
  { id: 'hormuz-red-beach-aerial' },
  { id: 'hormuz-red-cliff' },
  { id: 'hyrcanian-autumn-clouds' },
  { id: 'hyrcanian-cloud-village' },
  { id: 'persian-garden-fin-pavilion' },
  { id: 'persian-garden-miniature-garden' },
];

/** Target widths, ascending. Anything wider than the source is skipped. */
const WIDTHS = [480, 720, 960, 1280, 1600, 1920];

if (!fs.existsSync(srcDir)) {
  console.error(`build-showcase-media: source directory not found: ${srcDir}`);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

for (const frame of FRAMES) {
  const from = path.join(srcDir, `${frame.id}.jpg`);
  if (!fs.existsSync(from)) {
    console.error(`build-showcase-media: missing source ${frame.id}.jpg`);
    process.exitCode = 1;
    continue;
  }

  const meta = await sharp(from).rotate().metadata();
  const srcWidth = meta.width ?? 0;
  const srcHeight = meta.height ?? 0;
  if (!srcWidth || !srcHeight) {
    console.error(`build-showcase-media: cannot read dimensions for ${frame.id}`);
    process.exitCode = 1;
    continue;
  }

  const right = frame.crop?.right ?? 0;
  const bottom = frame.crop?.bottom ?? 0;
  const width = Math.max(1, srcWidth - right);
  const height = Math.max(1, srcHeight - bottom);

  let pipeline = sharp(from).rotate();
  if (right || bottom) pipeline = pipeline.extract({ left: 0, top: 0, width, height });

  const widths = WIDTHS.filter((w) => w <= width);
  if (widths.length === 0) widths.push(width);
  else if (widths[widths.length - 1] < width) widths.push(width);

  for (const target of widths) {
    const base = pipeline.clone().resize({ width: target, kernel: 'lanczos3', withoutEnlargement: true });
    await base.clone().avif({ quality: 65, effort: 6 }).toFile(path.join(outDir, `${frame.id}-${target}.avif`));
    await base.clone().webp({ quality: 86, effort: 5 }).toFile(path.join(outDir, `${frame.id}-${target}.webp`));
    await base
      .clone()
      .jpeg({ quality: 88, mozjpeg: true, progressive: true })
      .toFile(path.join(outDir, `${frame.id}-${target}.jpg`));
  }

  await pipeline
    .clone()
    .resize({ width: 320, kernel: 'lanczos3', withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true, progressive: true })
    .toFile(path.join(outDir, `${frame.id}-thumb.jpg`));

  console.log(`built ${frame.id} (${width}×${height}) @ ${widths.join(', ')}`);
}

console.log(`\nShowcase renditions written to ${path.relative(root, outDir)}`);
