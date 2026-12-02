#!/usr/bin/env node
// Coverage ratchet (test-strategy.md): no metric may drop by more than 2 points versus coverage-baseline.json.
//   node scripts/coverage-ratchet.mjs            check (CI)
//   node scripts/coverage-ratchet.mjs --update   write the new baseline (after a deliberate improvement or reviewed change)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WORKSPACES = ['apps/web', 'packages/shared-utils', 'packages/search', 'packages/api-client', 'packages/ui'];
const METRICS = ['lines', 'branches', 'functions', 'statements'];
const TOLERANCE = Number(process.env.RATCHET_TOLERANCE ?? 2);
const baseFile = join(root, 'coverage-baseline.json');

const current = {};
for (const ws of WORKSPACES) {
  const f = join(root, ws, 'coverage', 'coverage-summary.json');
  if (!existsSync(f)) { console.error(`✘ ${ws}: no coverage summary (run npm test first)`); process.exitCode = 1; continue; }
  const t = JSON.parse(readFileSync(f, 'utf8')).total;
  current[ws] = Object.fromEntries(METRICS.map((m) => [m, Math.round(t[m].pct * 100) / 100]));
}
if (process.argv.includes('--update')) {
  writeFileSync(baseFile, JSON.stringify(current, null, 2) + '\n');
  console.log('coverage baseline updated');
  process.exit(process.exitCode ?? 0);
}
if (!existsSync(baseFile)) { console.log('no baseline yet — run with --update once and commit coverage-baseline.json'); process.exit(process.exitCode ?? 0); }
const base = JSON.parse(readFileSync(baseFile, 'utf8'));
let bad = 0;
for (const [ws, cur] of Object.entries(current)) {
  for (const m of METRICS) {
    const b = base[ws]?.[m];
    if (b === undefined) continue;
    const drop = b - cur[m];
    const flag = drop > TOLERANCE;
    if (flag) bad++;
    if (flag || drop < -0.5) console.log(`${flag ? '✘' : '↑'} ${ws} ${m}: ${b}% → ${cur[m]}%`);
  }
}
console.log(bad ? `RATCHET FAIL: ${bad} metric(s) dropped more than ${TOLERANCE} points` : 'ratchet ok');
process.exit(bad || process.exitCode ? 1 : 0);
