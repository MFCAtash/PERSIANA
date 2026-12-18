#!/usr/bin/env node
// Copies everything the static site needs from the monorepo into apps/web/public (generated, git-ignored except fonts):
//   fonts (packages/fonts) · ornaments (svg-library/themed) · brand logos · tokens/ui CSS for 404.html · approved images · GeoJSON
// Run by `npm run dev` / `npm run build` (prebuild).  Needs only the `yaml` dependency.
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { buildMediaDir, processImage } from './lib/images.mjs';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(web, '..', '..');
const pub = join(web, 'public');
const content = process.env.PERSIANA_CONTENT_DIR ? resolve(process.env.PERSIANA_CONTENT_DIR) : join(repo, 'content');
const yml = (f) => parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const fresh = (d) => { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); };

/*
 * Serialize syncs. `npm run dev` and `npm run build` both invoke sync, and both
 * wipe/rewrite public/media. Two of them running at once used to delete the
 * output directory underneath the other process, which surfaced as sharp
 * "unable to open for write / No such file or directory". A cross-process lock
 * plus a non-destructive media sync (below) removes that race.
 */
const lockPath = join(web, '.sync.lock');
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function acquireLock() {
  const started = Date.now();
  for (;;) {
    try {
      const fd = openSync(lockPath, 'wx');
      writeFileSync(fd, String(process.pid));
      closeSync(fd);
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try {
        // A lock older than 10 minutes is assumed stale (crashed process).
        if (Date.now() - statSync(lockPath).mtimeMs > 10 * 60 * 1000) {
          unlinkSync(lockPath);
          continue;
        }
      } catch {
        continue; // lock vanished between checks, retry immediately
      }
      if (Date.now() - started > 120_000) {
        throw new Error('sync-assets: another sync is still running (.sync.lock held) — wait for it or delete apps/web/.sync.lock');
      }
      sleep(250);
    }
  }
}
function releaseLock() {
  try { unlinkSync(lockPath); } catch { /* already gone */ }
}
process.on('exit', releaseLock);
process.on('SIGINT', () => { releaseLock(); process.exit(130); });
process.on('SIGTERM', () => { releaseLock(); process.exit(143); });
acquireLock();

// fonts (same layout fonts.css expects)
await import('../../../packages/fonts/scripts/sync-to-web.mjs');

// ornaments
fresh(join(pub, 'ornaments'));
for (const theme of ['dark', 'editorial']) cpSync(join(repo, 'packages/ui/svg-library/themed', theme), join(pub, 'ornaments', theme), { recursive: true });

// brand logos — never wipe this directory: custom project marks live here too
mkdirSync(join(pub, 'brand'), { recursive: true });
const logoDir = join(repo, 'design/brand/logo');
for (const f of readdirSync(logoDir).filter((n) => n.endsWith('.svg'))) cpSync(join(logoDir, f), join(pub, 'brand', f));

// Open Graph images (code-drawn, no photographs)
mkdirSync(join(pub, 'og'), { recursive: true });
for (const l of ['fa', 'en']) cpSync(join(repo, `design/brand/og/og-${l}.png`), join(pub, 'og', `og-${l}.png`));

// css for the static 404.html (hashed Next chunks cannot be linked from a hand-written page)
mkdirSync(join(pub, 'assets'), { recursive: true });
cpSync(join(repo, 'packages/design-tokens/dist/tokens.css'), join(pub, 'assets/tokens.css'));
cpSync(join(repo, 'packages/ui/src/styles/ui.css'), join(pub, 'assets/ui.css'));

// images (approved only) + GeoJSON.
// Do NOT wipe public/media: dev and build both run this script and a wipe races
// with the other process (and with Next's file watcher). processImage already
// overwrites only changed files, so an incremental sync is safe and idempotent.
mkdirSync(join(pub, 'media'), { recursive: true });
// Stories media is source material (not generated): keep it in sync.
const storiesMedia = join(web, 'media', 'stories');
if (existsSync(storiesMedia)) cpSync(storiesMedia, join(pub, 'media', 'stories'), { recursive: true });
// Story posters are 1280x720 JPEGs (~87-223 KB each). Build responsive AVIF/WebP/JPEG
// renditions beside the originals (same deterministic names the client helpers use)
// so a 92 px mini-thumb downloads the 240 px AVIF, not the full poster.
const storyPosterImgs = await buildMediaDir(join(web, 'media', 'stories', 'posters'), join(pub, 'media', 'stories', 'posters'));

// Cinematic showcase renditions (built by scripts/build-showcase-media.mjs).
// These are fully generated; drop any stale strays (e.g. sources) before copying.
const showcaseMedia = join(web, 'media', 'showcase');
const showcaseDest = join(pub, 'media', 'showcase');
if (existsSync(showcaseMedia)) {
  // Fully generated output: rebuild cleanly so removed frames cannot linger.
  fresh(showcaseDest);
  cpSync(showcaseMedia, showcaseDest, { recursive: true });
}
mkdirSync(join(pub, 'data'), { recursive: true });
const pilot = yml(join(content, 'heritage/_pilot.yaml')).works;
const geoFile = join(content, 'heritage/_geo.yaml');
const geo = existsSync(geoFile) ? yml(geoFile) : { works: {}, verified: false };
let imgs = 0, skipped = 0, vids = 0;
for (const w of pilot) {
  const mf = join(content, 'heritage', w.slug, 'media.yaml');
  if (!existsSync(mf)) continue;
  const manifest = {};
  // Create the target directory before sharp writes into it.
  mkdirSync(join(pub, 'media', w.slug), { recursive: true });
  for (const im of yml(mf).images ?? []) {
    if (im.status !== 'approved') { skipped++; continue; }
    const src = join(content, 'heritage', w.slug, 'images', im.file_name);
    if (!existsSync(src)) { console.error(`✘ missing image ${w.slug}/${im.file_name}`); process.exitCode = 1; continue; }
    manifest[im.file_name] = await processImage(src, join(pub, 'media', w.slug));
    imgs++;
  }
  writeFileSync(join(pub, 'media', w.slug, 'manifest.json'), JSON.stringify(manifest));
  // self-hosted videos (approved only): file + poster + captions are copied as they are into /media/<slug>/videos/
  for (const v of yml(mf).videos ?? []) {
    if (v.status !== 'approved') continue;
    for (const f of [v.file_name, v.poster_file, v.captions_fa, v.captions_en].filter(Boolean)) {
      const src = join(content, 'heritage', w.slug, 'videos', f);
      if (!existsSync(src)) { console.error(`✘ missing video file ${w.slug}/${f}`); process.exitCode = 1; continue; }
      mkdirSync(join(pub, 'media', w.slug, 'videos'), { recursive: true });
      cpSync(src, join(pub, 'media', w.slug, 'videos', f));
    }
    vids++;
  }
}

// Royal archive (kings/empires covers + galleries) and the homepage hero:
// build AVIF/WebP/JPEG renditions from the committed originals under `public/`
// into the git-ignored `public/media`, so a 300px card never downloads a
// full-size JPEG and the hero can pick a modern, correctly sized file.
// Royal artwork is unusually detailed (jewellery, embroidery, four-panel
// collages), so at the default AVIF quality the mobile hero renditions were
// 116–151 KB at 960 px and pushed the king/empire detail LCP past 2.5 s on
// Slow-4G. Quality 38 cuts most of them to roughly 50–70 KB; a 74 bytes/px
// adaptive cap (≈69 KB at 960 px) keeps the few extreme brocade/detail
// outliers — e.g. Malik-Shah I / Seljuk gallery-2, 110 KB at q38 — inside the
// same mobile budget by stepping their AVIF quality down to the floor.
let royalImgs = 0;
for (const kind of ['kings', 'empires']) {
  const kindDir = join(pub, 'royal', kind);
  if (!existsSync(kindDir)) continue;
  for (const entry of readdirSync(kindDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    royalImgs += await buildMediaDir(join(kindDir, entry.name), join(pub, 'media', 'royal', kind, entry.name), {
      avifQuality: 38,
      avifMaxBytesPerWidth: 74,
    });
  }
}
const heroImgs = await buildMediaDir(join(pub, 'hero'), join(pub, 'media', 'hero'));

// The antique map (footer banner, explore stage) is a 334 KB JPEG at 1080 px.
// Its own ladder tops out at 960 so the 691 px footer banner can name a 720 px
// candidate instead of downloading the full-size original.
// The engraving's dense grain makes standard-quality AVIF unusually heavy
// (176 KB at 960 px) and it is the mobile LCP element on /explore/, so this one
// source uses AVIF quality 32 (69 KB at 960 px, still legible on the map labels).
const mapImgs = await buildMediaDir(join(pub, 'maps'), join(pub, 'media', 'maps'), { widths: [480, 720, 960], avifQuality: 32 });

for (const locale of ['fa', 'en']) {
  const fc = {
    type: 'FeatureCollection',
    features: pilot.filter((w) => geo.works?.[w.slug]).map((w) => ({
      type: 'Feature', id: w.slug,
      geometry: { type: 'Point', coordinates: geo.works[w.slug] },
      properties: { slug: w.slug, name: locale === 'fa' ? w.name_fa : w.name_en, approximate: !geo.verified },
    })),
  };
  writeFileSync(join(pub, 'data', `works.${locale}.geojson`), JSON.stringify(fc));
}
console.log(`sync-assets: ${imgs} images processed (${skipped} not approved), ${storyPosterImgs} story poster renditions, ${royalImgs} royal renditions, ${heroImgs} hero renditions, ${mapImgs} map renditions, ${vids} videos copied, ornaments, brand, og, css, geojson`);
