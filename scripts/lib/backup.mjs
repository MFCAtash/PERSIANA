// Pure helpers for scripts/backup.mjs and scripts/restore.mjs (no dependencies, no side effects at import).
//
// A backup is a *directory snapshot* plus a SHA-256 manifest, so it can be verified without a database,
// a tar binary or an encryption tool. The optional PostgreSQL dump is produced by the CLI through
// pg_dump and recorded in the same manifest. Retention is the documented "7 daily + 4 weekly" rule:
// keep the newest snapshot of each of the last N UTC days and of each of the last M ISO weeks.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const SCHEMA = 1;

export const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

export const sha256File = (file) => sha256(readFileSync(file));

/** Recursively lists files under `dir` as {rel, abs, size}; paths are POSIX so a manifest is portable. */
export function walk(dir, { ignore = [] } = {}) {
  const ignoreHit = (rel) =>
    ignore.some((rule) => (rule instanceof RegExp ? rule.test(rel) : rel === rule || rel.startsWith(rule.replace(/\/?$/, '/'))));
  const out = [];
  const visit = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const abs = join(current, entry.name);
      const rel = relative(dir, abs).split(sep).join('/');
      if (ignoreHit(rel)) continue;
      if (entry.isDirectory()) visit(abs);
      else if (entry.isFile()) out.push({ rel, abs, size: statSync(abs).size });
    }
  };
  visit(dir);
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

/** One manifest entry per file: path (relative to the backed-up root), byte size and SHA-256. */
export function buildManifest(dir, { root = 'content', createdAt = new Date().toISOString(), extra = {} } = {}) {
  const files = walk(dir).map((f) => ({ path: f.rel, size: f.size, sha256: sha256File(f.abs) }));
  const bytes = files.reduce((sum, f) => sum + f.size, 0);
  return { schema: SCHEMA, createdAt, root, files, bytes, ...extra };
}

/** Re-hashes every file in `manifest` and reports missing, changed and unexpected files. */
export function verifyManifest(dir, manifest) {
  const present = new Map(walk(dir).map((f) => [f.rel, f]));
  const ok = [];
  const missing = [];
  const mismatched = [];
  for (const file of manifest.files ?? []) {
    const found = present.get(file.path);
    if (!found) {
      missing.push(file.path);
      continue;
    }
    if (sha256File(found.abs) !== file.sha256) mismatched.push(file.path);
    else ok.push(file.path);
    present.delete(file.path);
  }
  const extra = [...present.keys()].sort();
  return { ok: missing.length === 0 && mismatched.length === 0, checked: (manifest.files ?? []).length, okFiles: ok.length, missing, mismatched, extra };
}

export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

/** ISO-8601 week key (UTC), e.g. 2026-W51. Week 1 is the week of the first Thursday. */
export function weekKey(date) {
  const d = new Date(Date.UTC(new Date(date).getUTCFullYear(), new Date(date).getUTCMonth(), new Date(date).getUTCDate()));
  const dayNum = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - dayNum + 3); // Thursday of the current week
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  firstThursday.setUTCDate(firstThursday.getUTCDate() - ((firstThursday.getUTCDay() + 6) % 7) + 3);
  const week = 1 + Math.round((d - firstThursday) / (7 * 86400000));
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/**
 * Keeps the newest snapshot of each of the last `keepDaily` UTC days, plus the newest snapshot of each
 * of the last `keepWeekly` ISO weeks (a weekly snapshot already kept as a daily one is not counted twice).
 * entries: [{name, createdAt: Date|string}]. Returns {keep: string[], drop: string[]}.
 */
export function selectRetention(entries, { keepDaily = 7, keepWeekly = 4 } = {}) {
  const sorted = entries
    .map((e) => ({ name: e.name, createdAt: new Date(e.createdAt) }))
    .filter((e) => !Number.isNaN(e.createdAt.getTime()))
    .sort((a, b) => b.createdAt - a.createdAt);
  const keep = new Set();
  const newestPerDay = new Map();
  for (const e of sorted) if (!newestPerDay.has(dayKey(e.createdAt))) newestPerDay.set(dayKey(e.createdAt), e);
  [...newestPerDay.values()].slice(0, keepDaily).forEach((e) => keep.add(e.name));
  const newestPerWeek = new Map();
  for (const e of sorted) if (!newestPerWeek.has(weekKey(e.createdAt))) newestPerWeek.set(weekKey(e.createdAt), e);
  [...newestPerWeek.values()].slice(0, keepWeekly).forEach((e) => keep.add(e.name));
  return { keep: sorted.filter((e) => keep.has(e.name)).map((e) => e.name), drop: sorted.filter((e) => !keep.has(e.name)).map((e) => e.name) };
}

/** UTC slot name for a backup directory, e.g. 20261216T123456Z (sortable, filesystem-safe). */
export const slotName = (now = new Date()) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

const int = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
};

/** CLI options for backup, from argv + environment. */
export function parseBackupArgs(argv, env = {}) {
  const value = (arg, name) => (arg.startsWith(`--${name}=`) ? arg.slice(name.length + 3) : null);
  const next = (arg, name, argv, i) => (arg === `--${name}` ? argv[i + 1] : null);
  const options = {
    content: env.PERSIANA_BACKUP_CONTENT || 'content',
    out: env.PERSIANA_BACKUP_DIR || 'backups',
    keepDaily: int(env.PERSIANA_BACKUP_KEEP_DAILY, 7),
    keepWeekly: int(env.PERSIANA_BACKUP_KEEP_WEEKLY, 4),
    databaseUrl: env.PERSIANA_DATABASE_URL || '',
    skipDb: false,
    requireDb: false,
    dryRun: false,
    json: false,
    now: new Date(),
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const set = (name, key, parse = (v) => v) => {
      const v = value(arg, name) ?? next(arg, name, argv, i);
      if (v !== null && v !== undefined) options[key] = parse(v);
    };
    if (arg === '--skip-db') options.skipDb = true;
    else if (arg === '--require-db') options.requireDb = true;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--json') options.json = true;
    else if (arg.startsWith('--content')) set('content', 'content');
    else if (arg.startsWith('--out')) set('out', 'out');
    else if (arg.startsWith('--keep-daily')) set('keep-daily', 'keepDaily', int);
    else if (arg.startsWith('--keep-weekly')) set('keep-weekly', 'keepWeekly', int);
    else if (arg.startsWith('--database-url')) set('database-url', 'databaseUrl');
  }
  return options;
}