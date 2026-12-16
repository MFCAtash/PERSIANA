#!/usr/bin/env node
// Content + (optional) PostgreSQL backup with a SHA-256 manifest and daily/weekly retention.
//
//   node scripts/backup.mjs                       # content/ -> backups/<UTC stamp>/content + prune
//   node scripts/backup.mjs --dry-run --json      # show the plan, write nothing
//   PERSIANA_DATABASE_URL=postgresql://… node scripts/backup.mjs   # also pg_dump into the same slot
//
// The static site has no state beyond the repository, so the content tree is the primary backup; the
// API's PostgreSQL index is derived from it (ADR-0001) and is dumped only when a URL is given. A dump
// failure is a warning unless --require-db is passed, so a content-only backup never depends on pg_dump.
// Restore and verify with scripts/restore.mjs. See docs/phase-9/DEVOPS.fa.md.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildManifest, parseBackupArgs, selectRetention, slotName } from './lib/backup.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const options = parseBackupArgs(process.argv.slice(2), process.env);

function fail(message) {
  console.error(`backup: ${message}`);
  process.exit(2);
}

function readExisting(outDir) {
  if (!existsSync(outDir)) return [];
  return readdirSync(outDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => {
      const dir = join(outDir, e.name);
      const manifestPath = join(dir, 'manifest.json');
      let createdAt = statSync(dir).mtime;
      if (existsSync(manifestPath)) {
        try {
          createdAt = new Date(JSON.parse(readFileSync(manifestPath, 'utf8')).createdAt);
        } catch {
          /* keep the directory mtime as the fallback */
        }
      }
      return { name: e.name, dir, createdAt };
    });
}

const contentDir = resolve(root, options.content);
if (!existsSync(contentDir)) fail(`content directory not found: ${options.content}`);
const outDir = resolve(root, options.out);
const stamp = slotName(options.now);
const slot = join(outDir, stamp);

const plan = {
  createdAt: options.now.toISOString(),
  slot: stamp,
  contentDir: options.content,
  outDir: options.out,
  database: Boolean(options.databaseUrl) && !options.skipDb,
  dryRun: options.dryRun,
  keepDaily: options.keepDaily,
  keepWeekly: options.keepWeekly,
};

if (options.dryRun) {
  if (options.json) console.log(JSON.stringify({ ok: true, plan }, null, 1));
  else console.log(`backup (dry run): would copy ${options.content} -> ${options.out}/${stamp}/content, keep ${options.keepDaily} daily + ${options.keepWeekly} weekly`);
  process.exit(0);
}

mkdirSync(slot, { recursive: true });
cpSync(contentDir, join(slot, 'content'), { recursive: true });

let database = null;
if (options.databaseUrl && !options.skipDb) {
  const dumpPath = join(slot, 'db.dump');
  const result = spawnSync('pg_dump', ['--format=custom', `--file=${dumpPath}`, options.databaseUrl], { encoding: 'utf8' });
  if (result.status === 0) {
    database = { format: 'custom', file: 'db.dump', bytes: statSync(dumpPath).size };
  } else {
    const reason = (result.error?.message || result.stderr || `exit ${result.status}`).trim();
    if (options.requireDb) fail(`pg_dump failed: ${reason}`);
    console.error(`backup: pg_dump failed (${reason}); keeping the content snapshot only`);
    database = { error: reason };
  }
}

const manifest = buildManifest(join(slot, 'content'), {
  createdAt: options.now.toISOString(),
  root: 'content',
  extra: { slot: stamp, database },
});
writeFileSync(join(slot, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const all = readExisting(outDir);
const { keep, drop } = selectRetention(all, { keepDaily: options.keepDaily, keepWeekly: options.keepWeekly });
for (const name of drop) rmSync(join(outDir, name), { recursive: true, force: true });

const summary = { ok: true, slot: stamp, files: manifest.files.length, bytes: manifest.bytes, database, kept: keep.length, dropped: drop.length };
if (options.json) console.log(JSON.stringify(summary, null, 1));
else {
  console.log(`backup: ${manifest.files.length} file(s), ${(manifest.bytes / 1024).toFixed(1)} KiB -> ${options.out}/${stamp}`);
  console.log(`backup: database ${database?.error ? 'skipped (pg_dump failed)' : database ? `dumped (${(database.bytes / 1024).toFixed(1)} KiB)` : 'not requested'}`);
  console.log(`backup: retention kept ${keep.length}, removed ${drop.length}${drop.length ? ` (${drop.join(', ')})` : ''}`);
}