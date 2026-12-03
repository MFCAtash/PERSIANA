#!/usr/bin/env node
// Copies everything the static site needs from the monorepo into apps/web/public (generated, git-ignored except fonts):
//   fonts (packages/fonts) · ornaments (svg-library/themed) · brand logos · tokens/ui CSS for 404.html · approved images · GeoJSON
// Run by `npm run dev` / `npm run build` (prebuild).  Needs only the `yaml` dependency.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { processImage } from './lib/images.mjs';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(web, '..', '..');
const pub = join(web, 'public');
const content = process.env.PERSIANA_CONTENT_DIR ? resolve(process.env.PERSIANA_CONTENT_DIR) : join(repo, 'content');
const yml = (f) => parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const fresh = (d) => { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); };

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

// images (approved only) + GeoJSON
fresh(join(pub, 'media'));
// Stories media is source material (not generated): copy it back after the wipe.
const storiesMedia = join(web, 'media', 'stories');
if (existsSync(storiesMedia)) cpSync(storiesMedia, join(pub, 'media', 'stories'), { recursive: true });
mkdirSync(join(pub, 'data'), { recursive: true });
const pilot = yml(join(content, 'heritage/_pilot.yaml')).works;
const geoFile = join(content, 'heritage/_geo.yaml');
const geo = existsSync(geoFile) ? yml(geoFile) : { works: {}, verified: false };
let imgs = 0, skipped = 0, vids = 0;
for (const w of pilot) {
  const mf = join(content, 'heritage', w.slug, 'media.yaml');
  if (!existsSync(mf)) continue;
  const manifest = {};
  for (const im of yml(mf).images ?? []) {
    if (im.status !== 'approved') { skipped++; continue; }
    const src = join(content, 'heritage', w.slug, 'images', im.file_name);
    if (!existsSync(src)) { console.error(`✘ missing image ${w.slug}/${im.file_name}`); process.exitCode = 1; continue; }
    manifest[im.file_name] = await processImage(src, join(pub, 'media', w.slug));
    imgs++;
  }
  mkdirSync(join(pub, 'media', w.slug), { recursive: true });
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
console.log(`sync-assets: ${imgs} images processed (${skipped} not approved), ${vids} videos copied, ornaments, brand, og, css, geojson`);
