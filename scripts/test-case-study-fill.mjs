#!/usr/bin/env node
// Self-test: fixtures in a temp dir; proves values come from files and that missing data leaves the placeholder.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collect, fill, remaining } from './case-study-fill.mjs';

const t = (name, fn) => { fn(); console.log(`ok ${name}`); };
const md = ['| Metric | Target | Measured |', '|---|---|---|',
  '| Lighthouse performance / accessibility / SEO | a | **[MEASURE]** |', '| LCP / CLS / TBT | b | **[MEASURE]** |',
  '| JS per page | c | **[MEASURE]** |', '| axe violations | 0 | **[MEASURE]** |', '| Unit coverage | d | **[MEASURE]** |'].join('\n');

t('empty root leaves every placeholder', () => {
  const root = mkdtempSync(join(tmpdir(), 'cs-'));
  assert.equal(remaining(fill(md, collect(root))), 5);
});
t('values come from lighthouse, perf, coverage and e2e files', () => {
  const root = mkdtempSync(join(tmpdir(), 'cs-'));
  mkdirSync(join(root, '.lighthouseci'));
  const lhr = (p, a, s, lcp, cls, tbt, kb) => ({ finalUrl: `http://x/${p}`, categories: { performance: { score: p === 'a' ? 0.98 : 0.93 }, accessibility: { score: a }, seo: { score: s } }, audits: { 'largest-contentful-paint': { numericValue: lcp }, 'cumulative-layout-shift': { numericValue: cls }, 'total-blocking-time': { numericValue: tbt }, 'resource-summary': { details: { items: [{ resourceType: 'script', transferSize: kb * 1024 }] } } } });
  writeFileSync(join(root, '.lighthouseci/lhr-1.json'), JSON.stringify(lhr('a', 1, 1, 1200, 0.01, 40, 90)));
  writeFileSync(join(root, '.lighthouseci/lhr-2.json'), JSON.stringify(lhr('b', 0.97, 0.95, 2100, 0.04, 120, 130)));
  mkdirSync(join(root, 'docs/phase-3'), { recursive: true });
  writeFileSync(join(root, 'docs/phase-3/perf-report.md'), '| Page | HTML gz | JS gz |\n|---|---|---|\n| /fa/ | 5 | 70.5 | 1 |\n');
  mkdirSync(join(root, 'apps/web/coverage'), { recursive: true });
  writeFileSync(join(root, 'apps/web/coverage/coverage-summary.json'), JSON.stringify({ total: { lines: { pct: 88.2 }, branches: { pct: 75 }, functions: { pct: 90 } } }));
  mkdirSync(join(root, 'docs/phase-7'), { recursive: true });
  writeFileSync(join(root, 'docs/phase-7/phase7-run-report.md'), '| 7.1 | `e2e` | x | PASS | 1s |');
  const out = fill(md, collect(root));
  assert.equal(remaining(out), 0);
  assert.match(out, /93 \/ 97 \/ 95 \(worst of 2 runs on 2 URLs\)/);
  assert.match(out, /2\.1 s \/ 0\.0?4 \/ 120 ms/);
  assert.match(out, /130 KB transferred/);
  assert.match(out, /lines 88\.2%/);
  assert.match(out, /\| axe violations \| 0 \| 0 \(Playwright/);
});
t('failed e2e never produces an axe claim', () => {
  const root = mkdtempSync(join(tmpdir(), 'cs-'));
  mkdirSync(join(root, 'docs/phase-7'), { recursive: true });
  writeFileSync(join(root, 'docs/phase-7/phase7-run-report.md'), '| 7.1 | `e2e` | x | FAIL | 1s |');
  assert.equal(remaining(fill(md, collect(root))), 5);
});
console.log('all passed');
