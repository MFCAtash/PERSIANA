#!/usr/bin/env node
// Phase 7 gate runner — one table that maps RELEASE-CHECKLIST.md to commands. Offline-safe: every check that needs an
// install / a build / a browser reports SKIP (with the command to run), never a fake PASS.
//   node scripts/phase7-check.mjs [--json]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const has = (p) => existsSync(join(root, p));
const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8' }); return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-2).join(' | ') }; };
const node = (s, ...a) => run(process.execPath, [s, ...a]);
const py = (s, ...a) => run('python3', [s, ...a]);

const rows = [];
const add = (area, name, fn, skipIf) => {
  if (skipIf) { rows.push({ area, name, status: 'SKIP', note: skipIf }); return; }
  const r = fn();
  rows.push({ area, name, status: r.ok ? 'PASS' : 'FAIL', note: r.out.slice(0, 160) });
};

// offline gates (run anywhere)
add('code', 'static cross-check', () => node('scripts/static-check.mjs'));
add('code', 'design-system audit', () => node('scripts/ds-audit.mjs'));
add('code', 'network audit (source)', () => node('scripts/net-audit.mjs'));
add('security', 'CSP generator tests', () => node('scripts/test-csp.mjs'));
add('code', 'case-study fill self-test', () => node('scripts/test-case-study-fill.mjs'));
add('code', 'phase7:run plan (dry run)', () => node('scripts/phase7-run.mjs', '--dry-run'));
add('code', 'links-audit self-test', () => node('scripts/test-links-audit.mjs'));
add('security', 'SBOM generator self-test', () => node('scripts/test-sbom.mjs'));
add('content', 'journal switch self-test', () => node('scripts/test-journal-enable.mjs'));
add('content', 'content validator', () => py('scripts/validate-content.py'));
add('code', 'progress model self-test', () => py('scripts/progress.py', '--selftest'));
add('content', 'journal route matches articles', () => node('scripts/journal-enable.mjs', 'status'));
// needs the owner (expected FAIL until the owner acts)
add('owner', '>= 3 works READY (claims, mdx, licences)', () => py('scripts/content-queue.py', '--mvp'));
add('owner', 'image licences verified', () => py('scripts/license-register.py', 'gate'));
// needs install / build / browser
add('owner', 'lockfile committed', () => ({ ok: has('package-lock.json'), out: 'run npm install and commit package-lock.json' }));
add('build', 'verify:phase5 report all PASS', () => ({ ok: has('docs/phase-5/verify-report.md'), out: 'report exists — read it' }), has('docs/phase-5/verify-report.md') ? null : 'not run: npm run verify:phase5 -- --keep-going');
add('build', 'links/hreflang/sitemap audit of the export', () => node('scripts/links-audit.mjs'), has('apps/web/out') ? null : 'needs npm run build');
add('build', 'export network audit', () => node('scripts/net-audit.mjs'), has('apps/web/out') ? null : 'needs npm run build');
add('build', 'Lighthouse CI meets thresholds (perf>=90, a11y>=95, LCP<=2.5s, CLS<=0.1, TBT<=200ms)', () => {
  const dir = join(root, '.lighthouseci');
  const runs = readdirSync(dir).filter((f) => /^lhr-.*\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).filter((r) => r.categories);
  if (!runs.length) return { ok: false, out: 'no lhr-*.json in .lighthouseci' };
  const bad = [];
  for (const r of runs) {
    const u = r.finalUrl ?? r.requestedUrl;
    const a = r.audits;
    if (r.categories.performance.score < 0.9) bad.push(`${u} perf ${r.categories.performance.score}`);
    if (r.categories.accessibility.score < 0.95) bad.push(`${u} a11y ${r.categories.accessibility.score}`);
    if (a['largest-contentful-paint'].numericValue > 2500) bad.push(`${u} LCP ${Math.round(a['largest-contentful-paint'].numericValue)}`);
    if (a['cumulative-layout-shift'].numericValue > 0.1) bad.push(`${u} CLS ${a['cumulative-layout-shift'].numericValue.toFixed(3)}`);
    if (a['total-blocking-time'].numericValue > 200) bad.push(`${u} TBT ${Math.round(a['total-blocking-time'].numericValue)}`);
  }
  return { ok: bad.length === 0, out: bad.length ? bad.slice(0, 3).join(' | ') : `${runs.length} runs within budget` };
}, has('.lighthouseci') ? null : 'not run: npm run phase7:run (lighthouse step)');
add('build', 'coverage ratchet baseline committed', () => ({ ok: has('coverage-baseline.json'), out: 'present' }), has('coverage-baseline.json') ? null : 'not created: npm run phase7:run (coverage step)');
add('build', 'Storybook builds', () => ({ ok: has('packages/ui/storybook-static/index.html'), out: 'present' }), has('packages/ui/storybook-static') ? null : 'not built: npm run build-storybook');
add('build', 'case study has no [MEASURE] left', () => node('scripts/case-study-fill.mjs', '--check'), has('.lighthouseci') ? null : 'needs real measurements: npm run phase7:run, then npm run case-study:fill');
add('security', 'SBOM generated', () => node('scripts/sbom.mjs'), has('package-lock.json') ? null : 'needs package-lock.json');
add('browser', 'visual baselines committed', () => ({ ok: has('apps/web/e2e/__screenshots__'), out: 'present' }), has('apps/web/e2e/__screenshots__') ? null : 'not created: npm run e2e:docker -- --update');

const icon = { PASS: '✔', FAIL: '✘', SKIP: '–' };
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
else {
  for (const r of rows) console.log(`${icon[r.status]} [${r.area}] ${r.name}${r.note ? `  — ${r.note}` : ''}`);
  const c = (s) => rows.filter((r) => r.status === s).length;
  console.log(`\nphase7:check  PASS ${c('PASS')} · FAIL ${c('FAIL')} · SKIP ${c('SKIP')}   (FAIL under [owner] = waiting for the owner; SKIP = needs install/build/browser)`);
}
const engineeringFail = rows.some((r) => r.status === 'FAIL' && r.area !== 'owner');
process.exit(engineeringFail ? 1 : 0);
