#!/usr/bin/env node
// Captures a Chrome main-thread trace of the static export and reports the
// longest tasks and what each is made of, so a Total Blocking Time problem can be
// attributed to a specific style/layout/paint/script primitive instead of guessed at.
//   node scripts/profile-main-thread.mjs [--pages=/fa/,/en/] [--wait=6000]
// Flags (this is a diagnostic tool; Lighthouse is the scored gate):
//   --save=file.json   dump the raw trace events
//   --animations       list the animations running at the end of the wait
//   --mutate="css"     append CSS to every stylesheet (bisect a rule by disabling it)
//   --nofonts          abort woff2 requests (isolate font cost)
import http from 'node:http';
import { existsSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync, constants as zlibConstants } from 'node:zlib';
import { chromium } from '@playwright/test';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.PERF_OUT_DIR ? resolve(process.env.PERF_OUT_DIR) : join(web, 'out');
const PORT = Number(process.env.PROFILE_PORT ?? 4189);
const arg = (n, d) => { const h = process.argv.find((a) => a.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const PAGES = arg('pages', '/fa/').split(',').map((s) => s.trim()).filter(Boolean);
const WAIT = Number(arg('wait', '6000'));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
function server() {
  return http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = join(OUT, url);
    try {
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) file = join(OUT, url, 'index.html');
      if (!existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
      const type = MIME[extname(file)] ?? 'application/octet-stream';
      const isText = /^(text\/|application\/(json|javascript|xml|manifest\+json)|image\/svg)/.test(type);
      const accept = String(req.headers['accept-encoding'] || '');
      const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding' };
      let body = readFileSync(file);
      if (isText && body.length > 1024) {
        if (/\bbr\b/.test(accept)) { body = brotliCompressSync(body, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 } }); headers['Content-Encoding'] = 'br'; }
        else if (/\bgzip\b/.test(accept)) { body = gzipSync(body, { level: 6 }); headers['Content-Encoding'] = 'gzip'; }
      }
      res.writeHead(200, headers); res.end(body);
    } catch { res.writeHead(500); res.end('error'); }
  });
}

const CATEGORIES = [
  'devtools.timeline', 'blink.user_timing', 'v8', 'viz', 'latencyInfo',
  'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame',
  'disabled-by-default-devtools.timeline.invalidationTracking',
].join(',');

async function trace(browser, pagePath) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference', bypassCSP: true });
  const page = await context.newPage();
  const MUTATE = arg('mutate', '');
  if (MUTATE) {
    await page.route('**/*.css', async (route) => {
      const res = await route.fetch();
      const body = await res.text();
      await route.fulfill({ response: res, body: body + '\n' + MUTATE });
    });
  }
  if (process.argv.includes('--nofonts')) await page.route('**/*.woff2', (route) => route.abort());
  const cdp = await context.newCDPSession(page);
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const v of e.value) events.push(v); });
  await cdp.send('Tracing.start', { categories: CATEGORIES, transferMode: 'ReportEvents' });
  await page.goto(pagePath, { waitUntil: 'load', timeout: 60_000 }).catch(() => {});
  await page.waitForTimeout(WAIT);
  if (process.argv.includes('--animations')) {
    const anims = await page.evaluate(() => document.getAnimations().map((a) => {
      const eff = a.effect;
      const t = eff && eff.target;
      const timing = eff && eff.getTiming ? eff.getTiming() : {};
      return { name: a.animationName || a.transitionProperty || '(js)', tag: t ? t.tagName : null, cls: t ? String(t.className || '').slice(0, 70) : null, state: a.playState, dur: timing.duration, iter: timing.iterations };
    }));
    console.log(JSON.stringify(anims, null, 1));
  }
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end');
  await done;
  await context.close();
  return events;
}

// CrRendererMain = the page's main thread.
function mainTid(events) {
  for (const e of events) if (e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain') return { pid: e.pid, tid: e.tid };
  return null;
}

function analyze(events, pagePath) {
  const id = mainTid(events);
  if (!id) { console.log('no CrRendererMain thread found'); return; }
  const mine = events.filter((e) => e.pid === id.pid && e.tid === id.tid && e.ph === 'X' && e.dur > 0);
  mine.sort((a, b) => a.ts - b.ts);

  // Total busy time = span from first to last event minus idle gaps > 5ms.
  let busy = 0, longestGap = 0, prevEnd = mine[0]?.ts ?? 0;
  const byName = new Map();
  for (const e of mine) {
    const gap = e.ts - prevEnd;
    if (gap > 5000) longestGap = Math.max(longestGap, gap);
    else busy += Math.min(e.dur, gap > 0 ? gap : e.dur);
    byName.set(e.name, (byName.get(e.name) ?? 0) + e.dur);
    prevEnd = Math.max(prevEnd, e.ts + e.dur);
  }

  // Segment into top-level tasks: a task starts when there is a gap >= 0.4ms.
  const tasks = [];
  let cur = null;
  for (const e of mine) {
    if (!cur || e.ts - cur.end > 400) { if (cur) tasks.push(cur); cur = { start: e.ts, end: e.ts + e.dur, events: [e] }; }
    else { cur.end = Math.max(cur.end, e.ts + e.dur); cur.events.push(e); }
  }
  if (cur) tasks.push(cur);
  tasks.sort((a, b) => (b.end - b.start) - (a.end - a.start));

  const top = [...byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16);
  console.log(`\n===== ${pagePath} =====`);
  console.log(`main-thread busy ≈ ${Math.round(busy / 1000)}ms over a ${Math.round((mine.at(-1).ts - mine[0].ts) / 1000)}ms window; ${tasks.length} tasks`);
  console.log('\nTop events on the main thread (nested, so indicative):');
  for (const [n, d] of top) console.log(`  ${String(Math.round(d / 1000)).padStart(6)}ms  ${n}`);

  console.log('\nLongest tasks (gap > 0.4ms starts a new task):');
  for (const t of tasks.slice(0, 5)) {
    const dur = t.end - t.start;
    const inner = new Map();
    for (const e of t.events) inner.set(e.name, (inner.get(e.name) ?? 0) + e.dur);
    const detail = [...inner.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([n, d]) => `${n} ${Math.round(d / 1000)}ms`).join(', ');
    console.log(`  ${String(Math.round(dur / 1000)).padStart(6)}ms  ${detail}`);
  }

  // TBT proxy: real top-level RunTasks after FCP, over 50 ms, summed excess.
  const runs = mine.filter((e) => e.name === 'RunTask' && e.ph === 'X');
  const tops = runs.filter((t) => !runs.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur));
  const fcp = events.find((e) => e.name === 'firstContentfulPaint');
  let tbt = 0, tbtCount = 0;
  const fcpTs = fcp ? fcp.ts : 0;
  const blocking = (t) => { const start = Math.max(t.ts, fcpTs); const d = t.ts + t.dur - start; return d - 50000; };
  for (const t of tops) { const over = blocking(t); if (over > 0) { tbt += over; tbtCount++; } }
  console.log(`\nTBT proxy (top-level tasks >50ms after FCP): ${Math.round(tbt / 1000)}ms across ${tbtCount} task(s)`);
  for (const t of tops.filter((t) => blocking(t) > 0).sort((a, b) => b.dur - a.dur).slice(0, 6)) {
    const inner = new Map();
    for (const e of mine) if (e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t) inner.set(e.name, (inner.get(e.name) ?? 0) + e.dur);
    console.log(`  ${String(Math.round(t.dur / 1000)).padStart(5)}ms  ${[...inner.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, d]) => `${n} ${Math.round(d / 1000)}ms`).join(', ') || '(no instrumented children)'}`);
  }

  const t0 = tops.slice().sort((a, b) => b.dur - a.dur)[0];
  console.log('\nInside the longest task (every event, ≥0.5ms):');  const within = mine.filter((e) => e.ts >= t0.start - 1 && e.ts <= t0.end + 1).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  for (const e of within) if (e.dur >= 500) console.log(`  +${String(Math.round((e.ts - t0.start) / 1000)).padStart(5)}ms  ${String(Math.round(e.dur / 1000)).padStart(5)}ms  ${e.name}${e.args?.data?.url ? ' ' + String(e.args.data.url).replace(/^.*\//, '').slice(0, 50) : ''}${e.args?.data?.stack?.length ? ' [' + e.args.data.stack.length + ' frames]' : ''}`);

  // Hottest JS entry points, to name the code, not just the category.
  const calls = new Map();
  for (const e of mine) {
    if (e.name !== 'FunctionCall' && e.name !== 'v8.callFunction') continue;
    const fn = e.args?.data?.functionName || '';
    const url = String(e.args?.data?.url || '').replace(/^.*\//, '');
    const pos = e.args?.data?.lineNumber != null ? `${url}:${e.args.data.lineNumber}:${e.args.data.columnNumber}` : url;
    const key = (fn ? fn + ' @ ' : '') + (pos || '(anon)');
    calls.set(key, (calls.get(key) ?? 0) + e.dur);
  }
  console.log('\nHottest JS call sites:');
  for (const [k, d] of [...calls.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`  ${String(Math.round(d / 1000)).padStart(6)}ms  ${k}`);
}

async function main() {
  if (!existsSync(OUT)) { console.error(`no export at ${OUT}; run npm run build first`); process.exit(1); }
  const srv = server();
  await new Promise((r) => srv.listen(PORT, r));
  const base = `http://127.0.0.1:${PORT}`;
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ?? 'chrome' });
  const saveTo = arg('save', '');
  for (const p of PAGES) {
    const events = await trace(browser, base + p);
    if (saveTo) { writeFileSync(saveTo, JSON.stringify(events)); console.log(`saved ${events.length} events to ${saveTo}`); }
    analyze(events, p);
  }
  await browser.close();
  await new Promise((r) => srv.close(r));
}
main().catch((e) => { console.error(e); process.exit(1); });
