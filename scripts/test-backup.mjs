// node scripts/test-backup.mjs — unit + CLI round-trip tests for scripts/lib/backup.mjs, backup.mjs, restore.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildManifest, dayKey, parseBackupArgs, selectRetention, sha256File, slotName, verifyManifest, walk, weekKey } from './lib/backup.mjs';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const run = (script, args) => spawnSync(process.execPath, [join(root, script), ...args], { cwd: root, encoding: 'utf8' });

const tree = () => {
  const d = mkdtempSync(join(tmpdir(), 'persiana-btree-'));
  mkdirSync(join(d, 'heritage', 'a', 'images'), { recursive: true });
  writeFileSync(join(d, 'heritage', 'a', 'meta.yaml'), 'slug: a\n');
  writeFileSync(join(d, 'heritage', 'a', 'images', 'x.txt'), 'image-bytes');
  return d;
};

t('walk lists files with portable relative paths and sizes', () => {
  const d = tree();
  try {
    const files = walk(d);
    assert.deepEqual(files.map((f) => f.rel), ['heritage/a/images/x.txt', 'heritage/a/meta.yaml']);
    assert.equal(files[0].size, 11);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

t('buildManifest hashes every file and verifyManifest passes on an untouched tree', () => {
  const d = tree();
  try {
    const manifest = buildManifest(d, { createdAt: '2026-12-16T00:00:00.000Z' });
    assert.equal(manifest.schema, 1);
    assert.equal(manifest.files.length, 2);
    assert.equal(manifest.files[0].sha256, sha256File(join(d, 'heritage', 'a', 'images', 'x.txt')));
    const check = verifyManifest(d, manifest);
    assert.equal(check.ok, true);
    assert.equal(check.checked, 2);
    assert.equal(check.extra.length, 0);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

t('verifyManifest reports a changed file, a deleted file and an unexpected file', () => {
  const d = tree();
  try {
    const manifest = buildManifest(d);
    writeFileSync(join(d, 'heritage', 'a', 'meta.yaml'), 'tampered\n');
    rmSync(join(d, 'heritage', 'a', 'images', 'x.txt'));
    writeFileSync(join(d, 'heritage', 'a', 'new.txt'), 'new');
    const check = verifyManifest(d, manifest);
    assert.equal(check.ok, false);
    assert.deepEqual(check.mismatched, ['heritage/a/meta.yaml']);
    assert.deepEqual(check.missing, ['heritage/a/images/x.txt']);
    assert.deepEqual(check.extra, ['heritage/a/new.txt']);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

t('dayKey and weekKey are UTC and ISO-8601', () => {
  assert.equal(dayKey('2026-12-16T23:30:00Z'), '2026-12-16');
  assert.equal(dayKey('2026-12-16T00:10:00+03:30'), '2026-12-15');
  assert.match(weekKey('2026-12-16T12:00:00Z'), /^\d{4}-W\d{2}$/);
  assert.equal(weekKey('2026-01-01T12:00:00Z'), '2026-W01');
});

t('retention keeps the newest snapshot per day (daily)', () => {
  const { keep, drop } = selectRetention(
    [
      { name: 'a1', createdAt: '2026-12-16T10:00:00Z' },
      { name: 'a2', createdAt: '2026-12-16T12:00:00Z' },
      { name: 'b', createdAt: '2026-12-15T10:00:00Z' },
    ],
    { keepDaily: 7, keepWeekly: 0 },
  );
  assert.deepEqual(keep, ['a2', 'b']);
  assert.deepEqual(drop, ['a1']);
});

t('retention keeps the newest snapshot per week (weekly), never twice', () => {
  const days = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
  const entries = days.map((d) => ({ name: d, createdAt: `${d}T12:00:00Z` }));
  const { keep, drop } = selectRetention(entries, { keepDaily: 0, keepWeekly: 2 });
  assert.deepEqual(keep, ['2026-11-30', '2026-11-23']);
  assert.deepEqual(drop, ['2026-11-16', '2026-11-09', '2026-11-02']);
});

t('retention never drops a snapshot kept by both rules twice', () => {
  const entries = Array.from({ length: 10 }, (_, i) => ({ name: `d${9 - i}`, createdAt: `2026-12-${String(16 - i).padStart(2, '0')}T12:00:00Z` }));
  const { keep, drop } = selectRetention(entries, { keepDaily: 7, keepWeekly: 4 });
  assert.equal(new Set(keep).size, keep.length);
  assert.equal(keep.length + drop.length, entries.length);
  assert.ok(keep.includes('d9'));
});

t('slotName is a sortable, filesystem-safe UTC stamp', () => {
  assert.equal(slotName(new Date('2026-12-16T12:34:56.789Z')), '20261216T123456Z');
});

t('parseBackupArgs reads both --flag=value and --flag value, plus env defaults', () => {
  const env = { PERSIANA_DATABASE_URL: 'postgresql://db/x', PERSIANA_BACKUP_KEEP_DAILY: '3' };
  const a = parseBackupArgs(['--out', 'snapshots', '--keep-daily=5', '--skip-db', '--dry-run'], env);
  assert.equal(a.out, 'snapshots');
  assert.equal(a.keepDaily, 5);
  assert.equal(a.keepWeekly, 4);
  assert.equal(a.skipDb, true);
  assert.equal(a.dryRun, true);
  assert.equal(parseBackupArgs([], env).databaseUrl, 'postgresql://db/x');
  assert.equal(parseBackupArgs([], env).keepDaily, 3);
});

t('backup --dry-run writes nothing', () => {
  const d = tree();
  const out = join(mkdtempSync(join(tmpdir(), 'persiana-bout-')), 'never');
  try {
    const r = run('scripts/backup.mjs', [`--content=${d}`, `--out=${out}`, '--skip-db', '--dry-run', '--json']);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(existsSync(out), false);
    assert.equal(JSON.parse(r.stdout).plan.dryRun, true);
  } finally {
    rmSync(d, { recursive: true, force: true });
    rmSync(dirname(out), { recursive: true, force: true });
  }
});

t('backup then restore round-trips the content tree byte for byte', () => {
  const d = tree();
  const base = mkdtempSync(join(tmpdir(), 'persiana-brt-'));
  const out = join(base, 'backups');
  const dst = join(base, 'restored');
  try {
    const taken = run('scripts/backup.mjs', [`--content=${d}`, `--out=${out}`, '--skip-db', '--json']);
    assert.equal(taken.status, 0, taken.stderr);
    const summary = JSON.parse(taken.stdout);
    assert.equal(summary.files, 2);
    const slot = join(out, summary.slot);
    assert.equal(existsSync(join(slot, 'manifest.json')), true);

    const verified = run('scripts/restore.mjs', [`--from=${slot}`, '--verify-only', '--json']);
    assert.equal(verified.status, 0, verified.stderr);
    assert.equal(JSON.parse(verified.stdout).verified.ok, true);

    const restored = run('scripts/restore.mjs', [`--from=${slot}`, `--to=${dst}`, '--json']);
    assert.equal(restored.status, 0, restored.stderr);
    assert.equal(readFileSync(join(dst, 'heritage/a/meta.yaml'), 'utf8'), readFileSync(join(d, 'heritage/a/meta.yaml'), 'utf8'));
    assert.equal(readFileSync(join(dst, 'heritage/a/images/x.txt'), 'utf8'), 'image-bytes');
  } finally {
    rmSync(d, { recursive: true, force: true });
    rmSync(base, { recursive: true, force: true });
  }
});

t('restore refuses a damaged snapshot and a non-empty target unless --force', () => {
  const d = tree();
  const base = mkdtempSync(join(tmpdir(), 'persiana-bbad-'));
  const out = join(base, 'backups');
  const dst = join(base, 'restored');
  try {
    const taken = run('scripts/backup.mjs', [`--content=${d}`, `--out=${out}`, '--skip-db', '--json']);
    const slot = join(out, JSON.parse(taken.stdout).slot);
    writeFileSync(join(slot, 'content', 'heritage', 'a', 'meta.yaml'), 'corrupted\n');
    const damaged = run('scripts/restore.mjs', [`--from=${slot}`, '--verify-only']);
    assert.equal(damaged.status, 2);
    assert.match(damaged.stderr, /verification FAILED/);

    mkdirSync(dst, { recursive: true });
    writeFileSync(join(dst, 'keep.txt'), 'mine');
    const fresh = run('scripts/backup.mjs', [`--content=${d}`, `--out=${out}`, '--skip-db', '--json']);
    const freshSlot = join(out, JSON.parse(fresh.stdout).slot);
    const refused = run('scripts/restore.mjs', [`--from=${freshSlot}`, `--to=${dst}`]);
    assert.equal(refused.status, 2);
    assert.match(refused.stderr, /not empty/);
    assert.equal(readFileSync(join(dst, 'keep.txt'), 'utf8'), 'mine');

    const forced = run('scripts/restore.mjs', [`--from=${freshSlot}`, `--to=${dst}`, '--force', '--json']);
    assert.equal(forced.status, 0, forced.stderr);
    assert.equal(existsSync(join(dst, 'heritage', 'a', 'meta.yaml')), true);
    const previous = readdirSync(base).find((name) => name.startsWith('restored.pre-restore-'));
    assert.ok(previous, 'the previous tree should be kept aside');
    assert.equal(readFileSync(join(base, previous, 'keep.txt'), 'utf8'), 'mine');
  } finally {
    rmSync(d, { recursive: true, force: true });
    rmSync(base, { recursive: true, force: true });
  }
});

console.log(`${n} backup checks passed`);