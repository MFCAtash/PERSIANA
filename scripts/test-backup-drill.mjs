// node scripts/test-backup-drill.mjs — tests for scripts/lib/drill.mjs and the real drill CLI.
//
// Two layers: (1) the pure helpers that decide/compare, and (2) one real end-to-end run of
// scripts/backup-drill.mjs against a throwaway workspace, which is the whole point of the drill —
// it must prove the backup/restore tools actually round-trip, not merely that a function returns true.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareTrees, drillMarkdown, fixtureFiles, fixturePath, parseDrillArgs, retentionExpectation, syntheticSlots } from './lib/drill.mjs';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

t('fixtureFiles is small, clearly synthetic and includes a binary image', () => {
  const files = fixtureFiles();
  const keys = Object.keys(files);
  assert.ok(keys.some((k) => k.endsWith('meta.yaml')));
  assert.ok(keys.some((k) => k.endsWith('fa.mdx')));
  assert.ok(keys.some((k) => k.endsWith('photo.bin')));
  assert.ok(Buffer.isBuffer(files[keys.find((k) => k.endsWith('photo.bin'))]));
  assert.equal(fixturePath('/tmp/ws'), join('/tmp/ws', 'fixture-content'));
});

t('compareTrees reports identical, changed, missing and extra files by hash', () => {
  const base = mkdtempSync(join(tmpdir(), 'persiana-cmp-'));
  const a = join(base, 'a');
  const b = join(base, 'b');
  try {
    for (const dir of [a, b]) {
      mkdirSync(join(dir, 'sub'), { recursive: true });
      writeFileSync(join(dir, 'one.txt'), 'one');
      writeFileSync(join(dir, 'sub', 'two.txt'), 'two');
    }
    assert.deepEqual(compareTrees(a, b), { ok: true, files: 2, missing: [], extra: [], changed: [] });

    writeFileSync(join(b, 'one.txt'), 'ONE');
    let cmp = compareTrees(a, b);
    assert.equal(cmp.ok, false);
    assert.deepEqual(cmp.changed, ['one.txt']);

    rmSync(join(b, 'sub', 'two.txt'));
    writeFileSync(join(b, 'extra.txt'), 'extra');
    cmp = compareTrees(a, b);
    assert.deepEqual(cmp.missing, ['sub/two.txt']);
    assert.deepEqual(cmp.extra, ['extra.txt']);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

t('syntheticSlots makes sortable, filesystem-safe names with valid ISO timestamps', () => {
  const slots = syntheticSlots(['2026-12-16', '2026-12-15']);
  assert.equal(slots.length, 2);
  for (const s of slots) {
    assert.match(s.name, /^\d{8}T\d{6}Z$/);
    assert.ok(!Number.isNaN(new Date(s.createdAt).getTime()));
  }
  assert.notEqual(slots[0].name, slots[1].name);
});

t('retentionExpectation keeps the newest per day then per week, never double-counting', () => {
  const entries = [
    { name: 'd0-newest', createdAt: '2026-12-16T20:00:00Z' },
    { name: 'd0-older', createdAt: '2026-12-16T01:00:00Z' },
    { name: 'd1', createdAt: '2026-12-15T10:00:00Z' },
    { name: 'old', createdAt: '2026-01-01T10:00:00Z' },
  ];
  const { keep, drop } = retentionExpectation(entries, { keepDaily: 2, keepWeekly: 1 });
  assert.deepEqual([...keep].sort(), ['d0-newest', 'd1']);
  assert.deepEqual(drop, ['d0-older', 'old']);
});

t('drillMarkdown shows a PASS/FAIL headline and one row per step', () => {
  const text = drillMarkdown({
    ranAt: '2026-12-16T00:00:00.000Z',
    workspace: '/tmp/ws',
    steps: [
      { name: 'backup', status: 'pass', detail: '4 files' },
      { name: 'corrupt', status: 'fail', detail: 'nope' },
      { name: 'db', status: 'skip', detail: 'no --db-url' },
    ],
  });
  assert.match(text, /\*\*FAIL\*\*/);
  assert.match(text, /\| backup \| ✅ \|/);
  assert.match(text, /\| corrupt \| ⛔ \|/);
  assert.match(text, /\| db \| ⏭️ \|/);
  assert.equal((text.match(/^\| \d+ \|/gm) ?? []).length, 3);
});

t('parseDrillArgs reads flags, spaced values and the environment', () => {
  const d = parseDrillArgs([], {});
  assert.equal(d.md, true);
  assert.equal(d.json, false);
  assert.equal(d.soft, false);
  assert.equal(d.restoreDb, false);
  assert.equal(d.out, 'docs/phase-9/BACKUP-DRILL.md');
  assert.equal(d.keepDaily, 7);
  assert.equal(d.keepWeekly, 4);

  const a = parseDrillArgs(['--json', '--no-md', '--soft', '--restore-db', '--db-url=postgresql://x', '--keep-daily', '3', '--out=docs/x.md'], {});
  assert.equal(a.json, true);
  assert.equal(a.md, false);
  assert.equal(a.soft, true);
  assert.equal(a.restoreDb, true);
  assert.equal(a.dbUrl, 'postgresql://x');
  assert.equal(a.keepDaily, 3);
  assert.equal(a.out, 'docs/x.md');

  const env = parseDrillArgs([], { PERSIANA_DATABASE_URL: 'postgresql://env', PERSIANA_DRILL_OUT: 'docs/env.md', PERSIANA_DRILL_NOW: '2026-12-16T00:00:00Z' });
  assert.equal(env.dbUrl, 'postgresql://env');
  assert.equal(env.out, 'docs/env.md');
  assert.equal(env.now.toISOString(), '2026-12-16T00:00:00.000Z');
});

t('the drill runs end to end and every executed step passes', () => {
  const ws = mkdtempSync(join(tmpdir(), 'persiana-drill-test-'));
  try {
    const run = spawnSync(process.execPath, [join(root, 'scripts', 'backup-drill.mjs'), '--json', '--no-md', `--workspace=${ws}`], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    const result = JSON.parse(run.stdout);
    assert.equal(result.steps.filter((s) => s.status === 'fail').length, 0);
    const names = result.steps.map((s) => s.name);
    assert.ok(names.some((name) => /refuses the damaged snapshot/.test(name)));
    assert.ok(names.some((name) => /byte-identical/.test(name)));
    assert.equal(result.steps.filter((s) => s.status === 'skip').length, 1, 'only the database step should be skipped by default');
  } finally {
    rmSync(ws, { recursive: true, force: true });
  }
});

console.log(`${n} backup-drill checks passed`);
