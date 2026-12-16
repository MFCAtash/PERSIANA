#!/usr/bin/env node
// Restore and verify a backup written by scripts/backup.mjs.
//
//   node scripts/restore.mjs --from=backups/20261216T120000Z --verify-only
//   node scripts/restore.mjs --from=backups/20261216T120000Z --to=content --dry-run
//   node scripts/restore.mjs --from=backups/20261216T120000Z --to=content --force
//   node scripts/restore.mjs --from=backups/20261216T120000Z --db-url=postgresql://… --restore-db
//
// `--verify-only` re-hashes every file against manifest.json and never writes. A restore refuses to
// overwrite an existing target unless `--force` is given, and then keeps the old tree as
// `<to>.pre-restore-<stamp>` instead of deleting it. Database restore is explicit (`--restore-db`) and
// needs pg_restore; it is destructive by nature (`--clean --if-exists`).
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slotName, verifyManifest } from './lib/backup.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const arg = (name) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};
const spaced = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : null;
};
const flag = (name) => process.argv.includes(`--${name}`);

const fromArg = arg('from') ?? spaced('from');
if (!fromArg) {
  console.error('restore: --from=<backup slot> is required (see `node scripts/backup.mjs`)');
  process.exit(2);
}
const from = resolve(root, fromArg);
const to = resolve(root, arg('to') ?? spaced('to') ?? 'content');
const databaseUrl = arg('db-url') ?? spaced('db-url') ?? process.env.PERSIANA_DATABASE_URL ?? '';
const verifyOnly = flag('verify-only');
const dryRun = flag('dry-run');
const force = flag('force');
const restoreDb = flag('restore-db');
const json = flag('json');

const manifestPath = join(from, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error(`restore: ${manifestPath} not found — that directory is not a PERSIANA backup`);
  process.exit(2);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const contentRoot = join(from, manifest.root ?? 'content');
if (!existsSync(contentRoot)) {
  console.error(`restore: ${contentRoot} not found; the backup slot is incomplete`);
  process.exit(2);
}

const verification = verifyManifest(contentRoot, manifest);
const result = { ok: verification.ok, from: fromArg, to: arg('to') ?? 'content', verified: verification, copied: false, previous: null, database: null };

if (!verification.ok && !force) {
  if (json) console.log(JSON.stringify({ ...result, ok: false }, null, 1));
  else {
    console.error(`restore: verification FAILED (${verification.missing.length} missing, ${verification.mismatched.length} changed)`);
    for (const f of verification.missing.slice(0, 10)) console.error(`  missing: ${f}`);
    for (const f of verification.mismatched.slice(0, 10)) console.error(`  changed: ${f}`);
    console.error('restore: nothing was written; pass --force only if you accept the damaged files');
  }
  process.exit(2);
}
result.warning = verification.ok ? null : 'verification failed but --force was given';

if (verifyOnly) {
  if (json) console.log(JSON.stringify(result, null, 1));
  else console.log(`restore: ${verification.ok ? 'OK' : 'FAILED'} — ${verification.okFiles}/${verification.checked} file(s) match, ${verification.extra.length} unexpected, ${verification.missing.length} missing`);
  process.exit(verification.ok ? 0 : 2);
}

if (dryRun) {
  result.dryRun = true;
  if (json) console.log(JSON.stringify(result, null, 1));
  else console.log(`restore (dry run): ${verification.ok ? 'verified' : 'would force'} ${verification.checked} file(s) -> ${arg('to') ?? 'content'}`);
  process.exit(0);
}

let previous = null;
if (existsSync(to) && readdirSync(to).length > 0) {
  if (!force) {
    console.error(`restore: ${arg('to') ?? 'content'} is not empty; pass --force to replace it (the old tree is kept aside, not deleted)`);
    process.exit(2);
  }
  previous = `${to}.pre-restore-${slotName()}`;
  renameSync(to, previous);
}
cpSync(contentRoot, to, { recursive: true });
result.copied = true;
result.previous = previous ? previous.replace(root + '\\', '').replace(root + '/', '') : null;

if (restoreDb) {
  const dump = join(from, 'db.dump');
  if (!existsSync(dump)) {
    console.error('restore: no db.dump in that slot; the content tree was restored, the database was not');
    process.exit(2);
  }
  if (!databaseUrl) {
    console.error('restore: --restore-db needs --db-url (or PERSIANA_DATABASE_URL)');
    process.exit(2);
  }
  const r = spawnSync('pg_restore', ['--clean', '--if-exists', '--no-owner', `--dbname=${databaseUrl}`, dump], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`restore: pg_restore failed: ${(r.error?.message || r.stderr || `exit ${r.status}`).trim()}`);
    process.exit(2);
  }
  result.database = { restored: true, bytes: statSync(dump).size };
}

if (json) console.log(JSON.stringify(result, null, 1));
else {
  console.log(`restore: ${verification.checked} file(s) restored to ${arg('to') ?? 'content'}`);
  if (previous) console.log(`restore: previous tree kept at ${result.previous}`);
  if (result.database) console.log('restore: database restored with pg_restore');
}