#!/usr/bin/env node
// Step 7.6: replaces **[MEASURE]** cells in docs/case-study/FRONTEND-CASE-STUDY.md with numbers read from REAL run outputs.
// A cell is only filled when its source file exists; otherwise it stays **[MEASURE]** (never an invented number).
//   node scripts/case-study-fill.mjs [--check] [--root=<dir>]     --check: exit 1 while any [MEASURE] remains (release gate)
// Sources: .lighthouseci/lhr-*.json (+ manifest.json), docs/phase-3/perf-report.md, apps/web/coverage/coverage-summary.json,
//          docs/phase-7/phase7-run-report.md (e2e step status), docs/phase-7/steps.json is not required.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').slice(n.length + 3);
const MARK = '**[MEASURE]**';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

export function collect(root) {
  const m = {};
  const lh = join(root, '.lighthouseci');
  if (existsSync(lh)) {
    const files = readdirSync(lh).filter((f) => /^lhr-.*\.json$/.test(f));
    const runs = files.map((f) => readJson(join(lh, f))).filter((r) => r?.categories);
    if (runs.length) {
      const pct = (r, k) => Math.round((r.categories[k]?.score ?? 0) * 100);
      const num = (r, id) => r.audits?.[id]?.numericValue ?? 0;
      const script = (r) => (r.audits?.['resource-summary']?.details?.items ?? []).find((i) => i.resourceType === 'script')?.transferSize ?? 0;
      m.lighthouse = {
        runs: runs.length,
        urls: new Set(runs.map((r) => r.finalUrl ?? r.requestedUrl)).size,
        perfMin: Math.min(...runs.map((r) => pct(r, 'performance'))),
        a11yMin: Math.min(...runs.map((r) => pct(r, 'accessibility'))),
        seoMin: Math.min(...runs.map((r) => pct(r, 'seo'))),
        lcpMax: Math.max(...runs.map((r) => num(r, 'largest-contentful-paint'))),
        clsMax: Math.max(...runs.map((r) => num(r, 'cumulative-layout-shift'))),
        tbtMax: Math.max(...runs.map((r) => num(r, 'total-blocking-time'))),
        scriptMaxKB: Math.round(Math.max(...runs.map(script)) / 1024),
      };
    }
  }
  const perf = join(root, 'docs/phase-3/perf-report.md');
  if (existsSync(perf)) {
    const rows = readFileSync(perf, 'utf8').split('\n').filter((l) => /^\| \//.test(l)).map((l) => l.split('|').map((s) => s.trim()));
    const js = rows.map((r) => parseFloat(r[3])).filter(Number.isFinite);
    if (js.length) m.perf = { pages: js.length, jsMaxKB: Math.max(...js) };
  }
  const cov = readJson(join(root, 'apps/web/coverage/coverage-summary.json'))?.total;
  if (cov?.lines) m.coverage = { lines: cov.lines.pct, branches: cov.branches.pct, functions: cov.functions.pct };
  const rep = join(root, 'docs/phase-7/phase7-run-report.md');
  if (existsSync(rep)) {
    const e2e = /\| `e2e` \| [^|]*\| (PASS|FAIL|SKIPPED) \|/.exec(readFileSync(rep, 'utf8'))?.[1];
    if (e2e) m.e2e = e2e;
  }
  return m;
}

const f1 = (n) => (Math.round(n * 10) / 10).toString();

export function fill(md, m) {
  const out = md.split('\n').map((line) => {
    if (!line.startsWith('|') || !line.includes(MARK)) return line;
    const cell = (v) => line.replace(MARK, v);
    if (line.startsWith('| Lighthouse') && m.lighthouse) { const l = m.lighthouse; return cell(`${l.perfMin} / ${l.a11yMin} / ${l.seoMin} (worst of ${l.runs} runs on ${l.urls} URLs)`); }
    if (line.startsWith('| LCP') && m.lighthouse) { const l = m.lighthouse; return cell(`${f1(l.lcpMax / 1000)} s / ${(Math.round(l.clsMax * 100) / 100).toString()} / ${Math.round(l.tbtMax)} ms (worst run)`); }
    if (line.startsWith('| JS per page')) {
      if (m.lighthouse) return cell(`${m.lighthouse.scriptMaxKB} KB transferred (Lighthouse, worst run)`);
      if (m.perf) return cell(`${m.perf.jsMaxKB} KB gzip (perf budget, ${m.perf.pages} pages)`);
    }
    if (line.startsWith('| axe violations') && m.e2e === 'PASS') return cell('0 (Playwright + axe passed on every route, fa/en)');
    if (line.startsWith('| Unit coverage') && m.coverage) { const c = m.coverage; return cell(`lines ${c.lines}% · branches ${c.branches}% · functions ${c.functions}% (apps/web logic)`); }
    return line;
  });
  return out.join('\n');
}

export function remaining(md) { return md.split('\n').filter((l) => l.startsWith('|') && l.includes(MARK)).length; }

function main() {
  const root = arg('root') ? resolve(arg('root')) : defaultRoot;
  const file = join(root, 'docs/case-study/FRONTEND-CASE-STUDY.md');
  if (!existsSync(file)) { console.error('case study not found'); process.exit(1); }
  const md = readFileSync(file, 'utf8');
  if (process.argv.includes('--check')) { const n = remaining(md); console.log(n ? `case study: ${n} [MEASURE] cell(s) still open` : 'case study: all measured'); process.exit(n ? 1 : 0); }
  const m = collect(root);
  const next = fill(md, m);
  if (next !== md) writeFileSync(file, next);
  const n = remaining(next);
  console.log(`case study: filled ${remaining(md) - n} cell(s), ${n} still need a real run (${Object.keys(m).join(', ') || 'no data found'})`);
}
if (process.argv[1]?.endsWith('case-study-fill.mjs')) main();
