#!/usr/bin/env node
// Step 7.0-7.3 in ONE command, on the owner's machine (needs network). Runs the whole verification chain in order,
// never stops at the first failure (unless --stop), and writes everything that must be sent back into one folder + zip.
//   npm run phase7:run                    full chain
//   npm run phase7:run -- --dry-run       print the plan only (works offline)
//   npm run phase7:run -- --quick         no e2e / lighthouse / storybook (install, lint, typecheck, unit, build, audits)
//   npm run phase7:run -- --browsers      also e2e on Firefox, WebKit, Pixel 7, iPhone 14 (7.2 matrix)
//   npm run phase7:run -- --docker        also visual baselines in Docker (7.1; review the images before committing)
//   npm run phase7:run -- --only=build,links   run only the listed step ids
//   npm run phase7:run -- --stop          stop at the first failure
// Output: docs/phase-7/return-pack/{phase7-run-report.md, measured.json, + every report that exists} and phase7-return-pack.zip
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const only = (args.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);
const has = (p) => existsSync(join(root, p));
const lock = has('package-lock.json');

// [id, 7.x step, title, command, group, optional skipIf() => reason]
export const STEPS = [
  ['doctor', '7.0', 'Environment preflight', 'node scripts/doctor.mjs', 'core'],
  ['install', '7.0', lock ? 'npm ci (lockfile present)' : 'npm install (creates package-lock.json: commit it)', lock ? 'npm ci' : 'npm install', 'core'],
  ['msw', '7.0', 'MSW service worker', 'npx msw init apps/web/public --save', 'core', () => (has('apps/web/public/mockServiceWorker.js') ? 'already present' : null)],
  ['tokens', '7.0', 'Tokens + contrast gate + ui.css + api fixtures', 'npm run tokens:build && npm run tokens:contrast && npm run ui:css && npm run api:fixtures && npm run api:contract', 'core'],
  ['lint', '7.0', 'Lint', 'npm run lint', 'core'],
  ['typecheck', '7.0', 'Typecheck (all workspaces)', 'npm run typecheck', 'core'],
  ['unit', '7.1', 'Unit/integration tests with coverage thresholds', 'npm test', 'core'],
  ['coverage', '7.1', 'Coverage ratchet (creates baseline on first run)', 'node scripts/coverage-ratchet.mjs --update', 'core'],
  ['build', '7.0', 'Static export (prebuild validates content, assets, images, search index)', 'npm run build', 'core'],
  ['smoke', '7.2', 'Smoke audit of the export + DS audit + network audit', 'node scripts/smoke-routes.mjs && node scripts/ds-audit.mjs && node scripts/net-audit.mjs', 'core'],
  ['links', '7.2', 'Links / anchors / canonical / hreflang / sitemap audit of the export', 'node scripts/links-audit.mjs', 'core'],
  ['perf', '7.2', 'Performance budget (bytes), writes docs/phase-3/perf-report.md', 'node apps/web/scripts/perf-budget.mjs --write', 'core'],
  ['csp', '7.3', 'CSP audit of the export (enforced policy)', 'node scripts/csp.mjs', 'core'],
  ['sbom', '7.3', 'SBOM (CycloneDX) from package-lock.json', 'node scripts/sbom.mjs --out=docs/phase-7/sbom.cdx.json', 'core'],
  ['audit', '7.3', 'Dependency audit (runtime: high, all: critical)', 'npm audit --omit=dev --audit-level=high && npm audit --audit-level=critical', 'core'],
  ['storybook', '7.6', 'Storybook build (a11y addon, both themes, RTL/LTR)', 'npm run build-storybook', 'ui'],
  ['pw-install', '7.1', 'Playwright Chromium', 'npx playwright install chromium', 'ui'],
  ['e2e', '7.1', 'Playwright e2e + axe on every route, fa/en', 'npm run e2e', 'ui'],
  ['lighthouse', '7.2', 'Lighthouse CI (main config: every indexable route x fa/en, 3 runs)', 'npx --yes @lhci/cli@0.15.x autorun --config=lighthouserc.main.json', 'ui'],
  ['browsers', '7.2', 'e2e on Firefox, WebKit, Pixel 7, iPhone 14', 'npx playwright install firefox webkit && npm run e2e:browsers', 'browsers'],
  ['visual', '7.1', 'Visual baselines in Docker (--update)', 'sh scripts/e2e-docker.sh --update', 'docker'],
  ['shots', '7.0', 'Review screenshots (6 widths x fa/en) + layout report', 'npm run review:shots', 'ui'],
  ['casestudy', '7.6', 'Fill measured numbers into the case study (only where data exists)', 'node scripts/case-study-fill.mjs', 'core'],
  ['gates', '7.0', 'phase7:check (all release gates)', 'node scripts/phase7-check.mjs', 'core'],
];

export function plan(a = args) {
  const quick = a.includes('--quick');
  const want = (g) => g === 'core' || (g === 'ui' && !quick) || (g === 'browsers' && a.includes('--browsers')) || (g === 'docker' && a.includes('--docker'));
  const o = (a.find((x) => x.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);
  return STEPS.filter(([id, , , , g]) => (o.length ? o.includes(id) : want(g)));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('phase7-run.mjs')) main();

function main() {
  const steps = plan();
  if (flag('--dry-run')) {
    console.log(`phase7:run plan (${steps.length} steps)`);
    for (const [id, n, title, cmd] of steps) console.log(`  ${n.padEnd(4)} ${id.padEnd(11)} ${title}\n         $ ${cmd}`);
    process.exit(0);
  }
  const env = { ...process.env, NEXT_PUBLIC_ALLOW_INDEXING: 'false', CI: process.env.CI ?? '1' };
  const results = [];
  let stopped = false;
  for (const [id, n, title, cmd, , skipIf] of steps) {
    if (stopped) { results.push({ id, n, title, status: 'SKIPPED', secs: 0, tail: 'an earlier step failed (--stop)' }); continue; }
    const why = skipIf?.();
    if (why) { results.push({ id, n, title, status: 'SKIPPED', secs: 0, tail: why }); console.log(`– ${id}: ${why}`); continue; }
    process.stdout.write(`▶ ${n} ${id} … `);
    const t0 = Date.now();
    const r = spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8', env, maxBuffer: 128 * 1024 * 1024 });
    const secs = Math.round((Date.now() - t0) / 1000);
    const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim();
    const ok = r.status === 0;
    console.log(ok ? `ok (${secs}s)` : `FAILED exit ${r.status} (${secs}s)`);
    results.push({ id, n, title, status: ok ? 'PASS' : 'FAIL', secs, tail: out.split('\n').slice(ok ? -3 : -60).join('\n') });
    if (!ok && flag('--stop')) stopped = true;
  }
  const scrub = (t) => t.split(root).join('<repo>').split(process.env.HOME ?? process.env.USERPROFILE ?? '\u0000').join('~');
  const c = (s) => results.filter((r) => r.status === s).length;
  const md = scrub([
    '# Phase 7 run report', '',
    `Date: ${new Date().toISOString()} · Node ${process.version} · ${process.platform}/${process.arch} · lockfile: ${lock ? 'yes' : 'no (npm install creates it: commit it)'}`, '',
    `**${c('PASS')} passed · ${c('FAIL')} failed · ${c('SKIPPED')} skipped**`, '',
    '| Step | Id | What | Result | Time |', '|---|---|---|---|---|',
    ...results.map((r) => `| ${r.n} | \`${r.id}\` | ${r.title} | ${r.status} | ${r.secs}s |`), '',
    ...results.filter((r) => r.status === 'FAIL').flatMap((r) => [`## ✘ ${r.id} — ${r.title} (last 60 lines)`, '```', r.tail, '```', '']),
    'Send the whole `phase7-return-pack.zip`. Do not guess at causes: the first failing step usually explains the later ones.', '',
  ].join('\n'));
  const dir = join(root, 'docs/phase-7');
  const pack = join(dir, 'return-pack');
  rmSync(pack, { recursive: true, force: true });
  mkdirSync(pack, { recursive: true });
  writeFileSync(join(dir, 'phase7-run-report.md'), md);
  writeFileSync(join(pack, 'phase7-run-report.md'), md);
  writeFileSync(join(pack, 'steps.json'), JSON.stringify(results.map(({ id, n, status, secs }) => ({ id, step: n, status, secs })), null, 2));
  for (const f of ['docs/phase-3/perf-report.md', 'docs/phase-3/first-run-report.md', 'docs/phase-5/verify-report.md', 'docs/phase-5/review-shots/PROBLEMS.md', 'docs/phase-5/review-shots/layout-report.json', 'coverage-baseline.json', 'apps/web/coverage/coverage-summary.json', '.lighthouseci/manifest.json', 'docs/phase-7/sbom.cdx.json', 'docs/phase-5/CONTENT-QUEUE.md']) {
    if (has(f)) copyFileSync(join(root, f), join(pack, f.replaceAll('/', '__')));
  }
  const gates = spawnSync(process.execPath, ['scripts/phase7-check.mjs'], { cwd: root, encoding: 'utf8' });
  writeFileSync(join(pack, 'phase7-check.txt'), scrub(`${gates.stdout}${gates.stderr}`));
  const zip = spawnSync('python3', ['-c', 'import shutil,sys;shutil.make_archive(sys.argv[1],"zip",sys.argv[2])', join(dir, 'phase7-return-pack'), pack], { encoding: 'utf8' });
  console.log(`\n${c('PASS')} passed · ${c('FAIL')} failed · ${c('SKIPPED')} skipped`);
  console.log(`Report: docs/phase-7/phase7-run-report.md`);
  console.log(zip.status === 0 ? 'Send back: docs/phase-7/phase7-return-pack.zip' : 'Send back the folder: docs/phase-7/return-pack/ (python3 zip unavailable)');
  process.exit(c('FAIL') ? 1 : 0);
}
