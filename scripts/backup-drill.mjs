#!/usr/bin/env node
// A real backup/restore drill (not a unit test): it runs scripts/backup.mjs and scripts/restore.mjs
// against a throwaway content tree and writes evidence to docs/phase-9/BACKUP-DRILL.md.
//
//   npm run backup:drill                      # content-only (no database needed)
//   npm run backup:drill -- --json            # machine-readable
//   npm run backup:drill -- --no-md           # do not write the report
//   npm run backup:drill -- --keep-workspace  # leave the temp dir for inspection
//   npm run backup:drill -- --db-url=postgresql://… --restore-db   # DESTRUCTIVE: also dumps + restores the DB
//
// Steps: fixture → backup → verify → restore → byte-compare → backup → corrupt → prove refusal →
// retention prune equals selectRetention() prediction → (optional) database. Exit 1 on any executed failure.
// The real content/ tree is never touched.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectRetention } from './lib/backup.mjs';
import { compareTrees, drillMarkdown, fixtureFiles, parseDrillArgs, syntheticSlots } from './lib/drill.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const options = parseDrillArgs(process.argv.slice(2), process.env);
const workspace = resolve(options.workspace ?? mkdtempSync(join(tmpdir(), 'persiana-drill-')));
const steps = [];
const step = (name, status, detail) => {
  steps.push({ name, status, detail });
  const icon = { pass: 'ok  ', fail: 'FAIL', skip: 'skip' }[status] ?? status;
  if (!options.json) console.log(`${icon} ${name}${detail ? ` — ${detail}` : ''}`);
};
const node = (script, args) => spawnSync(process.execPath, [join(root, script), ...args], { cwd: root, encoding: 'utf8' });

// ---- workspace + fixture ------------------------------------------------------
mkdirSync(workspace, { recursive: true });
const fixture = join(workspace, 'fixture-content');
for (const [rel, body] of Object.entries(fixtureFiles())) {
  const path = join(fixture, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
}
step('fixture content written (never the real content/)', 'pass', `${Object.keys(fixtureFiles()).length} file(s) in a throwaway temp dir`);

// ---- A: backup → verify → restore → compare -----------------------------------
const outA = join(workspace, 'backups-a');
const backupA = node('scripts/backup.mjs', [`--content=${fixture}`, `--out=${outA}`, '--skip-db', '--json']);
if (backupA.status !== 0) {
  step('backup (content-only)', 'fail', (backupA.stderr || backupA.stdout || '').trim().split('\n').slice(-2).join(' | '));
} else {
  const summary = JSON.parse(backupA.stdout);
  const slotA = join(outA, summary.slot);
  step('backup (content-only)', 'pass', `${summary.files} file(s), ${summary.bytes} B → ${summary.slot}`);

  const verifyA = node('scripts/restore.mjs', [`--from=${slotA}`, '--verify-only', '--json']);
  const verified = verifyA.status === 0 ? JSON.parse(verifyA.stdout).verified : null;
  step('verify-only re-hashes the snapshot', verifyA.status === 0 && verified?.ok ? 'pass' : 'fail', verified ? `${verified.okFiles}/${verified.checked} match` : (verifyA.stderr || '').trim());

  const restoredA = join(workspace, 'restored-a');
  const restoreA = node('scripts/restore.mjs', [`--from=${slotA}`, `--to=${restoredA}`, '--json']);
  step('restore to a fresh directory', restoreA.status === 0 ? 'pass' : 'fail', (restoreA.stderr || '').trim() || 'restored to a fresh temp directory');

  const cmp = existsSync(restoredA) ? compareTrees(fixture, restoredA) : { ok: false, files: 0, missing: ['(no restore)'], extra: [], changed: [] };
  step('restored tree is byte-identical (SHA-256)', cmp.ok ? 'pass' : 'fail', `${cmp.files} file(s); missing ${cmp.missing.length}, extra ${cmp.extra.length}, changed ${cmp.changed.length}`);
}

// ---- B: corrupt a snapshot, prove the restore refuses it ---------------------
const outB = join(workspace, 'backups-b');
const backupB = node('scripts/backup.mjs', [`--content=${fixture}`, `--out=${outB}`, '--skip-db', '--json']);
if (backupB.status !== 0) {
  step('second backup for the corruption test', 'fail', (backupB.stderr || '').trim());
} else {
  const slotB = join(outB, JSON.parse(backupB.stdout).slot);
  const victim = join(slotB, 'content', 'heritage', 'demo', 'meta.yaml');
  writeFileSync(victim, 'slug: tampered\n');
  step('a snapshot file was deliberately corrupted', 'pass', 'heritage/demo/meta.yaml');
  const verifyB = node('scripts/restore.mjs', [`--from=${slotB}`, '--verify-only']);
  const refused = verifyB.status === 2 && /verification FAILED/.test(verifyB.stderr);
  step('restore refuses the damaged snapshot (exit 2, writes nothing)', refused ? 'pass' : 'fail', `exit ${verifyB.status}`);
}

// ---- C: prune step equals the pure retention prediction ----------------------
const outC = join(workspace, 'backups-c');
mkdirSync(outC, { recursive: true });
const oldDays = [-1, -2, -3, -5, -6, -8, -9, -13, -20, -27, -34, -41].map((delta) => {
  const d = new Date(options.now.getTime() + delta * 86400000);
  return d.toISOString().slice(0, 10);
});
for (const slot of syntheticSlots(oldDays)) {
  const dir = join(outC, slot.name);
  mkdirSync(join(dir, 'content', 'heritage', 'demo'), { recursive: true });
  writeFileSync(join(dir, 'content', 'heritage', 'demo', 'meta.yaml'), 'slug: old\n');
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ schema: 1, createdAt: slot.createdAt, root: 'content', files: [], bytes: 0 }) + '\n');
}
const backupC = node('scripts/backup.mjs', [`--content=${fixture}`, `--out=${outC}`, '--skip-db', '--json', `--keep-daily=${options.keepDaily}`, `--keep-weekly=${options.keepWeekly}`]);
if (backupC.status !== 0) {
  step('retention prune drill', 'fail', (backupC.stderr || '').trim());
} else {
  const summary = JSON.parse(backupC.stdout);
  const manifest = JSON.parse(readFileSync(join(outC, summary.slot, 'manifest.json'), 'utf8'));
  const entries = [...syntheticSlots(oldDays), { name: summary.slot, createdAt: manifest.createdAt }];
  const expected = selectRetention(entries, { keepDaily: options.keepDaily, keepWeekly: options.keepWeekly });
  const actual = readdirSync(outC, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  const matches = actual.length === expected.keep.length && actual.every((name) => expected.keep.includes(name));
  step(
    `prune keeps exactly ${options.keepDaily} daily + ${options.keepWeekly} weekly`,
    matches ? 'pass' : 'fail',
    `${actual.length} kept, ${summary.dropped} removed (predicted ${expected.keep.length} keep / ${expected.drop.length} drop)`,
  );
}

// ---- D: database (explicit and destructive) ----------------------------------
if (!options.dbUrl || !options.restoreDb) {
  step('database dump + restore', 'skip', options.dbUrl ? 'pass --restore-db to run it (destructive)' : 'set --db-url (and --restore-db) to include the database');
} else {
  const outD = join(workspace, 'backups-d');
  const backupD = node('scripts/backup.mjs', [`--content=${fixture}`, `--out=${outD}`, `--database-url=${options.dbUrl}`, '--require-db', '--json']);
  if (backupD.status !== 0) {
    step('database dump (pg_dump)', 'fail', (backupD.stderr || '').trim().split('\n').slice(-2).join(' | '));
  } else {
    const slotD = join(outD, JSON.parse(backupD.stdout).slot);
    step('database dump (pg_dump)', 'pass', statSync(join(slotD, 'db.dump')).size + ' B');
    const restoreD = node('scripts/restore.mjs', [`--from=${slotD}`, `--to=${join(workspace, 'restored-d')}`, '--restore-db', `--db-url=${options.dbUrl}`, '--json']);
    step('database restore (pg_restore --clean)', restoreD.status === 0 ? 'pass' : 'fail', (restoreD.stderr || '').trim());
  }
}

// ---- report -----------------------------------------------------------------
const result = { ranAt: options.now.toISOString(), workspace, steps };
const failed = steps.filter((s) => s.status === 'fail').length;

if (options.md) {
  const out = resolve(root, options.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, drillMarkdown(result), 'utf8');
  if (!options.json) console.log(`\nwritten ${options.out}`);
}
if (options.json) console.log(JSON.stringify(result, null, 1));
else console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'} — ${steps.filter((s) => s.status === 'pass').length} passed, ${failed} failed, ${steps.filter((s) => s.status === 'skip').length} skipped`);

if (!options.workspace) rmSync(workspace, { recursive: true, force: true }); // the default workspace is disposable
process.exit(failed === 0 || options.soft ? 0 : 1);