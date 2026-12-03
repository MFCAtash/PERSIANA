/**
 * Builds the Stories media bundle from the supplied vertical films.
 *
 * Usage:
 *   node scripts/build-story-media.mjs --src "C:/path/to/source/videos"
 *
 * It copies/renames each film, then uses the installed Chrome (Playwright
 * channel="chrome") to capture a 1280×720 poster and a 12-frame 160×90
 * sprite sheet from real frames. Output lands in apps/web/media/stories/,
 * which sync-assets.mjs copies into the static export.
 */
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argSrc = process.argv.indexOf('--src');
const srcDir = argSrc >= 0 ? process.argv[argSrc + 1] : path.join(root, 'content', 'stories-originals');
const outRoot = path.join(root, 'apps', 'web', 'media', 'stories');
const videoDir = path.join(outRoot, 'videos');
const posterDir = path.join(outRoot, 'posters');
const spriteDir = path.join(outRoot, 'sprites');

if (!srcDir || !fs.existsSync(srcDir)) {
  console.error(`build-story-media: source directory not found: ${srcDir}`);
  process.exit(1);
}

await Promise.all([videoDir, posterDir, spriteDir].map((d) => fsp.mkdir(d, { recursive: true })));

const map = [
  ['VID_20261202_153805_383.mp4', 'persepolis-lamassu', 0.08],
  ['VID_20261202_153840_907.mp4', 'persepolis-relief', 0.2],
  ['VID_20261202_153847_324.mp4', 'persepolis-inscription', 0.35],
  ['VID_20261202_153912_507.mp4', 'pasargadae-cyrus-tomb', 0.2],
  ['VID_20261202_154939_905.mp4', 'shushtar-water', 0.3],
  ['VID_20261202_154945_060.mp4', 'naqsh-e-jahan-imam-mosque', 0.5],
  ['VID_20261202_154953_404.mp4', 'naqsh-e-jahan-dome', 0.5],
  ['VID_20261202_154958_889.mp4', 'hyrcanian-forest-sign', 0.5],
  ['VID_20261202_155002_968.mp4', 'hyrcanian-forest-path', 0.55],
  ['VID_20261202_155007_955.mp4', 'bisotun-inscription', 0.3],
  ['VID_20261202_155020_586.mp4', 'bisotun-relief', 0.4],
  ['VID_20261202_155028_923.mp4', 'takht-e-soleyman-aerial', 0.85],
  ['VID_20261202_155034_137.mp4', 'takht-e-soleyman-guide', 0.06],
  ['VID_20261202_155303_601.mp4', 'behind-the-scenes-editing', 0.15],
  ['VID_20261202_155315_707.mp4', 'light-in-architecture', 0.25],
  ['VID_20261202_155322_103.mp4', 'persian-garden-pavilion', 0.2],
];

for (const [file, slug] of map) {
  const from = path.join(srcDir, file);
  if (!fs.existsSync(from)) throw new Error(`missing source video: ${from}`);
  await fsp.copyFile(from, path.join(videoDir, `${slug}.mp4`));
}

const server = http.createServer((req, res) => {
  const name = decodeURIComponent((req.url || '/').slice(1));
  if (!name) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end('<body></body>');
  }
  const full = path.join(srcDir, name);
  if (!fs.existsSync(full)) {
    res.writeHead(404);
    return res.end('no');
  }
  const stat = fs.statSync(full);
  const range = req.headers.range;
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    const s = m?.[1] ? Number(m[1]) : 0;
    const e = m?.[2] ? Number(m[2]) : stat.size - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${s}-${e}/${stat.size}`, 'Content-Length': e - s + 1 });
    fs.createReadStream(full, { start: s, end: e }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Length': stat.size });
    fs.createReadStream(full).pipe(res);
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`http://127.0.0.1:${port}/`);

const meta = [];
for (const [file, slug, posterFrac] of map) {
  const url = `http://127.0.0.1:${port}/${encodeURIComponent(file)}`;
  const info = await page.evaluate(async ({ url, posterFrac }) => {
    document.body.innerHTML = '';
    const v = document.createElement('video');
    v.src = url;
    v.muted = true;
    v.preload = 'auto';
    document.body.appendChild(v);
    await new Promise((resolve, reject) => {
      v.onloadedmetadata = resolve;
      v.onerror = () => reject(new Error('metadata failed'));
      setTimeout(() => reject(new Error('metadata timeout')), 20000);
    });
    const duration = v.duration;
    const width = v.videoWidth;
    const height = v.videoHeight;

    const frame = (t) =>
      new Promise((resolve) => {
        const draw = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 160;
          canvas.height = 90;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#05070d';
          ctx.fillRect(0, 0, 160, 90);
          const vr = width / height;
          const cr = 16 / 9;
          let sw, sh, sx, sy;
          if (vr > cr) {
            sh = height;
            sw = sh * cr;
            sx = (width - sw) / 2;
            sy = 0;
          } else {
            sw = width;
            sh = sw / cr;
            sx = 0;
            sy = (height - sh) / 2;
          }
          ctx.drawImage(v, sx, sy, sw, sh, 0, 0, 160, 90);
          resolve(canvas);
        };
        if (Math.abs(v.currentTime - t) < 0.05) return draw();
        v.addEventListener('seeked', draw, { once: true });
        v.currentTime = Math.min(Math.max(t, 0), Math.max(duration - 0.2, 0));
      });

    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 1280;
    posterCanvas.height = 720;
    const posterCtx = posterCanvas.getContext('2d');
    posterCtx.fillStyle = '#05070d';
    posterCtx.fillRect(0, 0, 1280, 720);
    await new Promise((resolve) => {
      v.addEventListener('seeked', resolve, { once: true });
      v.currentTime = Math.min(duration * posterFrac, Math.max(duration - 0.2, 0));
    });
    {
      const vr = width / height;
      const cr = 16 / 9;
      let sw, sh, sx, sy;
      if (vr > cr) {
        sh = height;
        sw = sh * cr;
        sx = (width - sw) / 2;
        sy = 0;
      } else {
        sw = width;
        sh = sw / cr;
        sx = 0;
        sy = (height - sh) / 2;
      }
      posterCtx.drawImage(v, sx, sy, sw, sh, 0, 0, 1280, 720);
    }

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 160 * 12;
    spriteCanvas.height = 90;
    const spriteCtx = spriteCanvas.getContext('2d');
    spriteCtx.fillStyle = '#05070d';
    spriteCtx.fillRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    for (let i = 0; i < 12; i++) {
      const frameCanvas = await frame((duration * (i + 0.5)) / 12);
      spriteCtx.drawImage(frameCanvas, i * 160, 0);
    }

    return {
      duration,
      width,
      height,
      poster: posterCanvas.toDataURL('image/jpeg', 0.86),
      sprite: spriteCanvas.toDataURL('image/jpeg', 0.8),
    };
  }, { url, posterFrac });

  await fsp.writeFile(path.join(posterDir, `${slug}.jpg`), Buffer.from(info.poster.split(',')[1], 'base64'));
  await fsp.writeFile(path.join(spriteDir, `${slug}.jpg`), Buffer.from(info.sprite.split(',')[1], 'base64'));
  meta.push({ slug, source: file, duration: Math.round(info.duration * 100) / 100, width: info.width, height: info.height });
  console.log(`${slug} — ${meta.at(-1).duration}s`);
}

await fsp.writeFile(path.join(outRoot, 'media-manifest.json'), `${JSON.stringify(meta, null, 2)}\n`);
await browser.close();
server.close();
console.log(`build-story-media: ${meta.length} films written to ${outRoot}`);
