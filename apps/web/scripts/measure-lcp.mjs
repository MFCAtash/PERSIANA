#!/usr/bin/env node
// Measures Largest Contentful Paint on the STATIC export (apps/web/out) under Lighthouse-style
// throttling, and reports WHICH element wins LCP and what was still downloading when it painted.
// It also accumulates CLS and, above 0.005, names the boxes that moved (selector, text, y before→after),
// so a layout shift can be attributed to the font/image/interaction that caused it.
//   node scripts/measure-lcp.mjs [--pages=/fa/,/en/] [--profile=all|mobile|desktop] [--runs=1] [--json]
// Profiles: mobile = Pixel 7 viewport + Slow-4G network + 4x CPU (Lighthouse mobile);
//           desktop = 1366x900, no throttling (local numbers, not CI numbers).
// This is the diagnostic the perf BUDGET (bytes) cannot give: bytes say what ships, this says what wins and when.
import http from 'node:http';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync, constants as zlibConstants } from 'node:zlib';
import { chromium } from '@playwright/test';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.PERF_OUT_DIR ? resolve(process.env.PERF_OUT_DIR) : join(web, 'out');
const PORT = Number(process.env.LCP_PORT ?? 4188);

const arg = (name, dflt) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : dflt;
};
const PAGES = arg('pages', '/fa/,/en/,/fa/works/persepolis/').split(',').map((p) => p.trim()).filter(Boolean);
const PROFILE = arg('profile', 'all');
const RUNS = Number(arg('runs', '1'));
const JSON_OUT = process.argv.includes('--json');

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
      // Compress like the real host (Cloudflare/Nginx) so the transferSize and the
      // bandwidth-limited LCP reflect what a user actually downloads, not raw bytes.
      const accept = String(req.headers['accept-encoding'] || '');
      const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding' };
      let body = readFileSync(file);
      if (isText && body.length > 1024) {
        if (/\bbr\b/.test(accept)) {
          body = brotliCompressSync(body, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 } });
          headers['Content-Encoding'] = 'br';
        } else if (/\bgzip\b/.test(accept)) {
          body = gzipSync(body, { level: 6 });
          headers['Content-Encoding'] = 'gzip';
        }
      }
      res.writeHead(200, headers);
      res.end(body);
    } catch { res.writeHead(500); res.end('error'); }
  });
}

// Runs inside the page before any app code: record every LCP candidate (with the element) and FCP.
const INIT = `(() => {
  window.__lcp = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp.push({
    startTime: e.startTime, renderTime: e.renderTime || e.loadTime || 0, size: e.size,
    url: e.url || null, tag: e.element ? e.element.tagName : null, id: e.element ? e.element.id : null,
    cls: e.element ? String(e.element.className || '') : null,
    src: e.element && e.element.currentSrc ? e.element.currentSrc : null,
    text: e.element ? String(e.element.textContent || '').trim().slice(0, 70) : null });
  }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  window.__fcp = 0;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__fcp = e.startTime; }).observe({ type: 'paint', buffered: true }); } catch {}
  window.__cls = 0;
  window.__shifts = [];
  const describe = (node) => {
    if (!node || node.nodeType !== 1) return '(non-element source)';
    const cls = node.className && typeof node.className === 'string' ? '.' + node.className.trim().split(/\\s+/).slice(0, 2).join('.') : '';
    return (node.tagName || '?') + (node.id ? '#' + node.id : '') + cls;
  };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    if (e.hadRecentInput) continue;
    window.__cls += e.value;
    // A layout-shift entry names the element(s) that moved and where they moved from/to.
    window.__shifts.push({ t: e.startTime, v: e.value, sources: (e.sources || []).map((s) => ({
      sel: describe(s.node), txt: s.node && s.node.nodeType === 1 ? String(s.node.textContent || '').trim().slice(0, 55) : '',
      prev: s.previousRect ? { x: Math.round(s.previousRect.x), y: Math.round(s.previousRect.y), w: Math.round(s.previousRect.width), h: Math.round(s.previousRect.height) } : null,
      cur: s.currentRect ? { x: Math.round(s.currentRect.x), y: Math.round(s.currentRect.y), w: Math.round(s.currentRect.width), h: Math.round(s.currentRect.height) } : null })) });
  } }).observe({ type: 'layout-shift', buffered: true }); } catch {}
})();`;

const PROFILES = {
  mobile: {
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
    cpu: 4, net: { latency: 150, download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8 },
  },
  desktop: { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 1, net: null },
};

async function measure(browser, pagePath, profileName) {
  const p = PROFILES[profileName];
  const context = await browser.newContext({
    viewport: p.viewport, deviceScaleFactor: p.deviceScaleFactor, isMobile: p.isMobile, hasTouch: p.hasTouch,
    userAgent: p.userAgent, reducedMotion: 'no-preference', bypassCSP: true,
  });
  const page = await context.newPage();
  await page.addInitScript(INIT);
  const cdp = await context.newCDPSession(page);
  if (p.net) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: p.net.latency, downloadThroughput: p.net.download, uploadThroughput: p.net.upload });
  }
  if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });

  const t0 = Date.now();
  await page.goto(pagePath, { waitUntil: 'load', timeout: 60_000 }).catch(() => {});
  // Let late LCP candidates settle (LCP can move while images/content arrive).
  await page.waitForTimeout(p.net ? 3500 : 1200);
  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const resources = performance.getEntriesByType('resource').map((r) => ({ name: r.name, initiatorType: r.initiatorType, start: r.startTime, end: r.responseEnd, transfer: r.transferSize }));
    const lcp = (window.__lcp || []).slice().sort((a, b) => a.startTime - b.startTime);
    const imgs = [...document.images].map((i) => ({ src: i.currentSrc || i.src, natural: i.naturalWidth, client: Math.round(i.clientWidth), sizes: i.getAttribute('sizes') }));
    return { lcp, fcp: window.__fcp || 0, cls: window.__cls || 0, shifts: (window.__shifts || []).slice().sort((a, b) => b.v - a.v).slice(0, 6), ttfb: nav.responseStart || 0, resources, imgs };
  });
  await context.close();
  const winner = data.lcp.length ? data.lcp[data.lcp.length - 1] : null;
  return { path: pagePath, profile: profileName, wallMs: Date.now() - t0, ...data, winner };
}

// What was still in flight at the LCP moment (the true bottleneck: the last thing needed to paint it).
function blocking(resources, lcpTime) {
  return resources
    .filter((r) => r.start <= lcpTime && r.end >= lcpTime - 120 && r.transfer > 0)
    .sort((a, b) => b.end - a.end)
    .slice(0, 4)
    .map((r) => `${r.name.split('/').pop()} (${Math.round(r.transfer / 1024)}KB, done ${Math.round(r.end)}ms)`);
}

function label(entry) {
  if (!entry) return 'none';
  if (entry.src) return `${entry.tag} img ${entry.src.split('/').pop()}`;
  if (entry.text) return `${entry.tag}${entry.id ? '#' + entry.id : ''} "${entry.text}"`;
  return `${entry.tag}${entry.id ? '#' + entry.id : ''}${entry.cls ? '.' + entry.cls.split(/\s+/)[0] : ''}`;
}

async function main() {
  if (!existsSync(OUT)) { console.error(`no export at ${OUT}; run npm run build first`); process.exit(1); }
  const srv = server();
  await new Promise((r) => srv.listen(PORT, r));
  const base = `http://127.0.0.1:${PORT}`;
  const profiles = PROFILE === 'all' ? ['mobile', 'desktop'] : [PROFILE];
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ?? 'chrome' });
  const rows = [];
  for (const profileName of profiles) {
    for (const pagePath of PAGES) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, base + pagePath, profileName));
      // Median by LCP startTime across runs.
      runs.sort((a, b) => (a.winner?.startTime ?? 0) - (b.winner?.startTime ?? 0));
      const r = runs[Math.floor(runs.length / 2)];
      rows.push({ path: pagePath, profile: profileName, lcp: r.winner?.startTime ?? 0, fcp: r.fcp, ttfb: r.ttfb, cls: r.cls, shifts: r.shifts, winner: r.winner, imgs: r.imgs, resources: r.resources, blocking: blocking(r.resources, r.winner?.startTime ?? 0) });
    }
  }
  await browser.close();
  await new Promise((r) => srv.close(r));

  if (JSON_OUT) { console.log(JSON.stringify(rows, null, 2)); return; }
  if (process.argv.includes('--waterfall')) {
    for (const r of rows) {
      console.log(`\n=== ${r.profile} ${r.path} — resources that finished before ${Math.round(r.lcp)}ms (LCP) ===`);
      for (const res of r.resources.filter((x) => x.transfer > 0).sort((a, b) => a.end - b.end).slice(0, 30)) {
        console.log(`  ${String(Math.round(res.start)).padStart(5)} → ${String(Math.round(res.end)).padStart(5)}ms  ${String(Math.round(res.transfer / 1024)).padStart(4)}KB  ${res.initiatorType.padEnd(9)} ${res.name.replace(/^.*\//, '')}`);
      }
    }
    return;
  }
  const LCP_BUDGET = 2500;
  console.log(`\nLCP on the static export (${OUT}) — target ≤ ${LCP_BUDGET}ms\n`);
  for (const r of rows) {
    const ok = r.lcp <= LCP_BUDGET ? 'PASS' : 'FAIL';
    console.log(`[${ok}] ${r.profile.padEnd(7)} ${r.path}`);
    console.log(`        LCP ${Math.round(r.lcp)}ms · FCP ${Math.round(r.fcp)}ms · TTFB ${Math.round(r.ttfb)}ms · CLS ${r.cls.toFixed(3)}`);
    if (r.cls >= 0.005 && r.shifts?.length) {
      console.log('        CLS sources (largest first):');
      for (const s of r.shifts) {
        const src = (s.sources || []).map((x) => `${x.sel}${x.txt ? ` "${x.txt}"` : ''}${x.prev && x.cur ? ` y ${x.prev.y}→${x.cur.y}` : ''}`).join(' + ') || '(no source — injected content)';
        console.log(`          ${s.v.toFixed(4)}  @${Math.round(s.t)}ms  ${src}`);
      }
    }
    console.log(`        winner: ${label(r.winner)}`);
    if (r.blocking.length) console.log(`        in flight at LCP: ${r.blocking.join(', ')}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
