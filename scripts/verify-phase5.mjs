#!/usr/bin/env node
// One command for roadmap 5.15 / 5.16 — runs the whole gate in order and writes docs/phase-5/verify-report.md.
//   npm run verify:phase5                 everything (needs `npm ci` done and, for e2e/visual, Playwright browsers)
//   npm run verify:phase5 -- --quick      skip build/e2e/perf/lighthouse (static + unit only)
//   npm run verify:phase5 -- --only=lint,test
//   npm run verify:phase5 -- --keep-going continue after a failure (default: stop at the first one)
// Each step records status, duration and the last lines of output, so the report can simply be sent back for triage.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const quick = args.includes('--quick');
const keepGoing = args.includes('--keep-going');
const only = (args.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);

// [id, title, command, group] — group "static" needs nothing installed; "unit" needs npm ci; "build"/"browser" need more.
const STEPS = [
  ['static', 'Offline cross-check (imports, exports, message keys, CSS classes)', 'node scripts/static-check.mjs', 'static'],
  ['ds', 'Design-System-only audit (no hand-written colours/classes)', 'node scripts/ds-audit.mjs', 'static'],
  ['net-src', 'No outbound network (source)', 'node scripts/net-audit.mjs', 'static'],
  ['csp', 'CSP helpers unit tests', 'node scripts/test-csp.mjs', 'static'],
  ['doctor', 'Environment preflight', 'npm run doctor', 'unit'],
  ['tokens', 'Tokens up to date + contrast gate', 'npm run tokens:build && npm run tokens:contrast', 'unit'],
  ['lint', 'Lint', 'npm run lint', 'unit'],
  ['typecheck', 'Typecheck', 'npm run typecheck', 'unit'],
  ['test', 'Unit tests (Vitest, all workspaces)', 'npm test', 'unit'],
  ['coverage', 'Coverage ratchet', 'node scripts/coverage-ratchet.mjs', 'unit'],
  ['build', 'Build static export (prebuild: validate content, assets, images, search index)', 'npm run build', 'build'],
  ['smoke', 'Smoke audit of the export (lang/dir/theme/h1/robots/sitemap/links)', 'npm run smoke', 'build'],
  ['csp-audit', 'CSP audit of the export (inline script hashes vs host limits)', 'node scripts/csp.mjs', 'build'],
  ['net-out', 'No outbound network (export)', 'node scripts/net-audit.mjs', 'build'],
  ['perf', 'Performance budget (bytes)', 'npm run perf', 'build'],
  ['e2e', 'Playwright e2e + axe (every route, fa/en)', 'npm run test:e2e -w @persiana/web', 'browser'],
];
const selected = STEPS.filter(([id, , , g]) => (only.length ? only.includes(id) : quick ? g === 'static' || g === 'unit' : true));

const results = [];
let stop = false;
for (const [id, title, cmd] of selected) {
  if (stop) { results.push({ id, title, status: 'SKIPPED', secs: 0, tail: 'not run (an earlier step failed; use --keep-going)' }); continue; }
  process.stdout.write(`\n▶ ${id}: ${title}\n  $ ${cmd}\n`);
  const t0 = Date.now();
  const r = spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8', env: { ...process.env, NEXT_PUBLIC_ALLOW_INDEXING: 'false', CI: process.env.CI ?? '1' } });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const secs = Math.round((Date.now() - t0) / 1000);
  const ok = r.status === 0;
  const tail = out.trim().split('\n').slice(-25).join('\n');
  results.push({ id, title, status: ok ? 'PASS' : 'FAIL', secs, tail: ok ? tail.split('\n').slice(-3).join('\n') : tail });
  console.log(ok ? `  ✔ ${secs}s` : `  ✘ exit ${r.status} (${secs}s)\n${tail.split('\n').slice(-8).map((l) => `    ${l}`).join('\n')}`);
  if (!ok && !keepGoing) stop = true;
}

const pass = results.filter((r) => r.status === 'PASS').length;
const fail = results.filter((r) => r.status === 'FAIL').length;
const md = [
  '# Phase 5 verification report',
  `Generated: ${new Date().toISOString()} · node ${process.version} · mode: ${only.length ? `only=${only.join(',')}` : quick ? 'quick' : 'full'}`,
  '',
  `**${pass} passed, ${fail} failed, ${results.length - pass - fail} skipped**`,
  '',
  '| Step | Status | Time |', '|---|---|---|',
  ...results.map((r) => `| ${r.title} (\`${r.id}\`) | ${r.status} | ${r.secs}s |`),
  '',
  ...results.filter((r) => r.status === 'FAIL').flatMap((r) => [`## ✘ ${r.id} — ${r.title}`, '```', r.tail, '```', '']),
  'Send this file back for triage. Visual review (screenshots) is a separate step: `npm run review:shots`.',
];
mkdirSync(join(root, 'docs/phase-5'), { recursive: true });
writeFileSync(join(root, 'docs/phase-5/verify-report.md'), md.join('\n') + '\n');
console.log(`\n${pass} passed, ${fail} failed → docs/phase-5/verify-report.md`);
process.exit(fail ? 1 : 0);
