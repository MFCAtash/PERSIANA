#!/usr/bin/env node
// First-run runner for Phase 3 (steps A1–A7) and stability (B8–B10).
//   node scripts/first-run.mjs            steps A (install → build → perf)
//   node scripts/first-run.mjs --b        also steps B (storybook build, e2e, coverage baseline)
//   node scripts/first-run.mjs --docker   also B9: visual baselines in Docker (slow; review the images before committing)
//   node scripts/first-run.mjs --keep-going   do not stop at the first failure (default stops, because later steps depend on earlier ones)
// Writes docs/phase-3/first-run-report.md: status of every step + the last lines of each failing step.
// Send that single file back to get the errors fixed. Works on macOS, Linux and Windows (no shell-specific syntax).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const withDocker = process.argv.includes('--docker');
const withB = process.argv.includes('--b') || withDocker;
const keepGoing = process.argv.includes('--keep-going');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

const A = [
  ['A0 doctor (preflight)', 'node', ['scripts/doctor.mjs']],
  ['A1 npm install', npm, ['install']],
  ['A2 msw init', npx, ['msw', 'init', 'apps/web/public', '--save'], { skipIf: () => existsSync(join(root, 'apps/web/public/mockServiceWorker.js')) }],
  ['A3a tokens:build', npm, ['run', 'tokens:build']],
  ['A3b ui:css', npm, ['run', 'ui:css']],
  ['A3c api:fixtures', npm, ['run', 'api:fixtures']],
  ['A5a lint', npm, ['run', 'lint']],
  ['A5b typecheck', npm, ['run', 'typecheck']],
  ['A5c test', npm, ['test']],
  ['A6a build', npm, ['run', 'build']],
  ['A6b smoke audit of the export', 'node', ['scripts/smoke-routes.mjs']],
  ['A6c perf', npm, ['run', 'perf']],
];
const B = [
  ['B8a build-storybook', npm, ['run', 'build-storybook']],
  ['B8b playwright browsers', npx, ['playwright', 'install', 'chromium']],
  ['B8c e2e (non-visual)', npm, ['run', 'e2e']],
  ...(withDocker ? [['B9 visual baselines (Docker)', 'sh', ['scripts/e2e-docker.sh', '--update']]] : []),
  ['B10 coverage ratchet baseline', 'node', ['scripts/coverage-ratchet.mjs', '--update']],
];

const rows = [];
let stop = false;
for (const [name, cmd, args, opt] of [...A, ...(withB ? B : [])]) {
  if (stop) { rows.push({ name, status: 'SKIPPED', tail: '' }); continue; }
  if (opt?.skipIf?.()) { rows.push({ name, status: 'SKIPPED (already done)', tail: '' }); continue; }
  process.stdout.write(`▶ ${name} … `);
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 });
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim();
  const ok = r.status === 0;
  console.log(ok ? `ok (${secs}s)` : `FAILED (${secs}s)`);
  rows.push({ name, status: ok ? 'PASS' : 'FAIL', secs, tail: ok ? '' : out.split('\n').slice(-60).join('\n') });
  if (!ok && !keepGoing) stop = true;
}

const node = spawnSync('node', ['-v'], { encoding: 'utf8' }).stdout.trim();
const scrub = (t) => t.split(root).join('<repo>').split(process.env.HOME ?? process.env.USERPROFILE ?? '\u0000').join('~');
const md = scrub([
  '# First-run report', '',
  `Date: ${new Date().toISOString()} · Node ${node} · ${process.platform}/${process.arch}`, '',
  '| Step | Result |', '|---|---|',
  ...rows.map((r) => `| ${r.name} | ${r.status}${r.secs ? ` (${r.secs}s)` : ''} |`), '',
  ...rows.filter((r) => r.status === 'FAIL').flatMap((r) => [`## ${r.name} — last 60 lines`, '```', r.tail, '```', '']),
].join('\n'));
mkdirSync(join(root, 'docs/phase-3'), { recursive: true });
writeFileSync(join(root, 'docs/phase-3/first-run-report.md'), md);
console.log(`\nReport: docs/phase-3/first-run-report.md  (${rows.filter((r) => r.status === 'FAIL').length} failing)`);
process.exit(rows.some((r) => r.status === 'FAIL') ? 1 : 0);
