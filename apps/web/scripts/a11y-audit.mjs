#!/usr/bin/env node
/**
 * Full axe accessibility audit over the static export (apps/web/out).
 *
 * Unlike e2e/a11y.spec.ts (the CI gate: serious/critical only, sampled pages), this report
 * covers every prerendered page and every impact level (at every selected viewport), so moderate/minor debt stays visible.
 *
 *   node scripts/a11y-audit.mjs [--filter=substring] [--limit=n] [--strict] [--json=path] [--list] [--viewports=mobile,tablet,desktop]
 *   npm run a11y:audit (workspace) / npm run a11y:audit -- --filter=kings (repo root)
 *
 * Exit 1 when serious/critical violations exist (or any violation with --strict).
 * Requires a prior `npm run build` and the Playwright Chromium browser (already a dev tool).
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { VIEWPORTS, parseViewports } from './lib/a11y-viewports.mjs';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
const args = process.argv.slice(2);
const opt = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
};
const filters = args
  .filter((a) => a.startsWith('--filter='))
  .flatMap((a) => a.slice('--filter='.length).split(','))
  .map((s) => s.trim())
  .filter(Boolean);
const limit = Number(opt('limit') || 0);
const strict = args.includes('--strict');
const listOnly = args.includes('--list');
const jsonPath = opt('json');
const viewports = parseViewports(opt('viewports'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };

function discoverPages() {
  const pages = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const rel = path.relative(outDir, path.dirname(full)).split(path.sep).join('/');
        pages.push(rel ? `/${rel}/` : '/');
      }
    }
  };
  walk(outDir);
  // `/_…` outputs are Next.js internal shells (e.g. _not-found), not routable content pages;
  // the user-facing global 404 lives at /404/ and stays in scope.
  return pages.filter((p) => !p.startsWith('/_')).sort();
}

async function main() {
  if (!fs.existsSync(path.join(outDir, 'index.html'))) {
    console.error(`a11y:audit: no static export at ${outDir} — run npm run build first`);
    process.exit(2);
  }
  let pages = discoverPages();
  if (filters.length) pages = pages.filter((p) => filters.some((f) => p.includes(f)));
  if (limit > 0) pages = pages.slice(0, limit);
  if (listOnly) {
    console.log(pages.join('\n'));
    return;
  }

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = path.join(outDir, urlPath);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) file = `${file}.html`;
    if (!fs.existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  const browser = await chromium.launch();

  const byRule = new Map();
  const byImpact = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const byViewport = {};
  for (const viewport of viewports) {
    byViewport[viewport] = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  }
  let checked = 0;
  try {
    for (const viewport of viewports) {
      const context = await browser.newContext({ viewport: VIEWPORTS[viewport], reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const route of pages) {
        await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        checked++;
        for (const violation of result.violations) {
          byImpact[violation.impact] = (byImpact[violation.impact] ?? 0) + violation.nodes.length;
          byViewport[viewport][violation.impact] = (byViewport[viewport][violation.impact] ?? 0) + violation.nodes.length;
          const entry = byRule.get(violation.id) || { id: violation.id, impact: violation.impact, description: violation.description, helpUrl: violation.helpUrl, pages: new Set(), nodes: [] };
          entry.pages.add(route);
          for (const node of violation.nodes.slice(0, 3)) {
            if (entry.nodes.length < 12) entry.nodes.push({ page: route, target: node.target.join(' '), html: node.html.slice(0, 220) });
          }
          byRule.set(violation.id, entry);
        }
        if (checked % 25 === 0) console.error(`  …${checked}/${pages.length * viewports.length} checks`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  const rules = [...byRule.values()].sort((a, b) => {
    const rank = { critical: 0, serious: 1, moderate: 2, minor: 3 };
    return rank[a.impact] - rank[b.impact] || b.pages.size - a.pages.size;
  }).map((r) => ({ ...r, pages: [...r.pages].sort() }));

  const report = { generatedAt: new Date().toISOString(), viewports, pagesChecked: checked, pagesTotal: pages.length, byImpact, byViewport, rules };
  if (jsonPath) {
    fs.mkdirSync(path.dirname(path.resolve(jsonPath)), { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 1), 'utf8');
  }

  console.log(`a11y:audit — ${checked} check(s) (${pages.length} page(s) × ${viewports.length} viewport(s))`);
  console.log(`  violations by impact: critical=${byImpact.critical} serious=${byImpact.serious} moderate=${byImpact.moderate} minor=${byImpact.minor}`);
  for (const viewport of viewports) {
    const v = byViewport[viewport];
    console.log(`  viewport ${viewport}: critical=${v.critical} serious=${v.serious} moderate=${v.moderate} minor=${v.minor}`);
  }
  for (const rule of rules) {
    console.log(`  [${rule.impact}] ${rule.id}: ${rule.pages.length} page(s) — ${rule.description}`);
    for (const node of rule.nodes.slice(0, 3)) console.log(`      ${node.page}  ${node.target}`);
  }
  if (jsonPath) console.log(`  report written to ${jsonPath}`);

  const blocking = byImpact.critical + byImpact.serious;
  if (blocking > 0 || (strict && rules.length > 0)) process.exit(1);
}

main().catch((error) => {
  console.error('a11y:audit failed:', error);
  process.exit(2);
});
