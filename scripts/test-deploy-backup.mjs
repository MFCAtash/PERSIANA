// node scripts/test-deploy-backup.mjs — static checks for the server-side backup assets.
//
// There is no bash or systemd on a Windows dev machine, so this proves the four deploy files are
// consistent with each other and with the repository CLI (paths, env vars, LF endings, guards)
// rather than executing them. The *behaviour* of the backup/restore tools is covered by
// scripts/test-backup.mjs and scripts/test-backup-drill.mjs.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const SHELL = 'deploy/backup/persiana-backup.sh';
const SERVICE = 'deploy/systemd/persiana-backup.service';
const TIMER = 'deploy/systemd/persiana-backup.timer';
const ENV = 'deploy/backup/backup.env.example';

t('all four deploy-backup assets exist', () => {
  for (const rel of [SHELL, SERVICE, TIMER, ENV]) assert.ok(existsSync(join(root, rel)), `${rel} is missing`);
});

t('the wrapper is a strict LF-only bash script that delegates to the repo CLI', () => {
  const text = read(SHELL);
  assert.match(text, /^#!\/usr\/bin\/env bash\n/);
  assert.match(text, /\nset -euo pipefail\n/);
  assert.ok(!text.includes('\r'), 'the shell script must use LF line endings');
  assert.match(text, /node scripts\/backup\.mjs/);
  assert.match(text, /node scripts\/restore\.mjs --from "\$PERSIANA_BACKUP_DIR\/\$slot" --verify-only/);
  // hardening steps must be guarded so a missing tool never fails the run
  assert.match(text, /command -v age/);
  assert.match(text, /command -v rclone/);
  // a lock so a slow backup cannot overlap
  assert.match(text, /flock/);
});

t('the wrapper only uses environment variables the example file documents', () => {
  const script = read(SHELL);
  const example = read(ENV);
  const used = new Set([...script.matchAll(/PERSIANA_[A-Z_]+/g)].map((m) => m[0]));
  for (const name of used) {
    assert.ok(example.includes(name), `${name} is used by the wrapper but missing from ${ENV}`);
  }
});

t('the service is a oneshot that runs the wrapper with the expected environment file', () => {
  const text = read(SERVICE);
  assert.match(text, /^\[Unit\]/m);
  assert.match(text, /^\[Service\]/m);
  assert.match(text, /^Type=oneshot$/m);
  assert.match(text, /^EnvironmentFile=-\/etc\/persiana\/backup\.env$/m);
  assert.match(text, /^ReadWritePaths=\/opt\/persiana\/backups$/m);
  const exec = text.match(/^ExecStart=(\/\S+)$/m)?.[1];
  assert.ok(exec, 'ExecStart must be an absolute path');
  // /opt/persiana/deploy/backup/persiana-backup.sh must be this repository's script
  assert.equal(exec.replace('/opt/persiana/', ''), SHELL);
});

t('the timer runs twice a day with persistence and triggers that service', () => {
  const text = read(TIMER);
  assert.match(text, /^\[Timer\]/m);
  assert.match(text, /^OnCalendar=\*-\*-\* 02,14:00:00 UTC$/m);
  assert.match(text, /^Persistent=true$/m);
  assert.match(text, /^Unit=persiana-backup\.service$/m);
  assert.match(text, /^WantedBy=timers\.target$/m);
});

t('the example env documents the retention defaults and the plain postgres scheme', () => {
  const text = read(ENV);
  assert.match(text, /^PERSIANA_BACKUP_KEEP_DAILY=7$/m);
  assert.match(text, /^PERSIANA_BACKUP_KEEP_WEEKLY=4$/m);
  const live = text.split('\n').filter((line) => !line.trim().startsWith('#'));
  assert.match(text, /^#?\s*PERSIANA_DATABASE_URL=postgresql:\/\//m);
  assert.ok(!live.some((line) => /postgresql\+psycopg/.test(line)), 'pg_dump needs the plain postgresql:// scheme');
});

console.log(`${n} deploy-backup checks passed`);
