#!/usr/bin/env bash
# PERSIANA scheduled backup wrapper (server-side).
#
# Run by systemd (deploy/systemd/persiana-backup.timer) or cron. It stays a thin shell around the
# repository's own CLI so there is one implementation of the backup format:
#     node scripts/backup.mjs --out "$PERSIANA_BACKUP_DIR" [--database-url "$PERSIANA_DATABASE_URL"]
# The SHA-256 manifest, the 7-daily + 4-weekly retention and the optional pg_dump all live in the CLI.
# This wrapper adds only what belongs on a server: a run lock, a log line, an explicit verify pass, and
# two *optional* hardening steps that are skipped when their tool is absent — at-rest encryption (`age`)
# and offsite copy (`rclone`). A plain content backup therefore never depends on age or rclone.
#
# Environment (EnvironmentFile=/etc/persiana/backup.env, or the cron environment):
#   PERSIANA_ROOT            checkout path                     (default /opt/persiana)
#   PERSIANA_BACKUP_DIR      where snapshots are written       (default $PERSIANA_ROOT/backups)
#   PERSIANA_BACKUP_LOG      log file                          (default $PERSIANA_BACKUP_DIR/backup.log)
#   PERSIANA_DATABASE_URL    plain postgresql://… to also pg_dump (optional; psycopg scheme not needed here)
#   PERSIANA_BACKUP_KEEP_DAILY / PERSIANA_BACKUP_KEEP_WEEKLY   retention (default 7 / 4)
#   PERSIANA_AGE_RECIPIENT   age public key; when set AND `age` exists, write <slot>.tar.gz.age
#   PERSIANA_RCLONE_REMOTE   rclone target, e.g. b2:persiana-backups; when set AND `rclone` exists, copy
#   PERSIANA_NOTIFY_WEBHOOK  optional webhook ping on failure (reuses scripts/uptime-check.mjs style)
#
# Manual run:  PERSIANA_ROOT=/opt/persiana deploy/backup/persiana-backup.sh
# Restore:     see docs/phase-9/BACKUP-RESTORE.fa.md (scripts/restore.mjs --from … --to …)
set -euo pipefail

PERSIANA_ROOT="${PERSIANA_ROOT:-/opt/persiana}"
PERSIANA_BACKUP_DIR="${PERSIANA_BACKUP_DIR:-$PERSIANA_ROOT/backups}"
PERSIANA_BACKUP_LOG="${PERSIANA_BACKUP_LOG:-$PERSIANA_BACKUP_DIR/backup.log}"
PERSIANA_BACKUP_KEEP_DAILY="${PERSIANA_BACKUP_KEEP_DAILY:-7}"
PERSIANA_BACKUP_KEEP_WEEKLY="${PERSIANA_BACKUP_KEEP_WEEKLY:-4}"

mkdir -p "$PERSIANA_BACKUP_DIR"

log() {
  printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" | tee -a "$PERSIANA_BACKUP_LOG" >&2
}

notify_failure() {
  local code="$1"
  [ -n "${PERSIANA_NOTIFY_WEBHOOK:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 10 -X POST -H 'content-type: application/json' \
      --data "{\"service\":\"persiana-backup\",\"status\":\"failed\",\"exit\":$code,\"host\":\"$(hostname)\"}" \
      "$PERSIANA_NOTIFY_WEBHOOK" >/dev/null 2>&1 || log "warning: failure webhook could not be delivered"
  fi
}

trap 'code=$?; log "backup FAILED (exit $code)"; notify_failure "$code"' ERR

# A second copy of the same "7 daily + 4 weekly" count already lives in the docs; keep the two in step.
if [ ! -x "$PERSIANA_ROOT/scripts/backup.mjs" ] && [ ! -f "$PERSIANA_ROOT/scripts/backup.mjs" ]; then
  log "checkout not found: $PERSIANA_ROOT/scripts/backup.mjs (set PERSIANA_ROOT)"
  exit 2
fi

# One backup at a time. flock is preferred; a mkdir lock is the portable fallback.
LOCKDIR="$PERSIANA_BACKUP_DIR/.lock"
if command -v flock >/dev/null 2>&1; then
  exec 9>"$LOCKDIR"
  flock -n 9 || { log "another backup is already running; nothing to do"; exit 0; }
elif ! mkdir "$LOCKDIR" 2>/dev/null; then
  log "another backup may be running ($LOCKDIR exists); remove it if stale"
  exit 0
fi

cd "$PERSIANA_ROOT"

args=(--out "$PERSIANA_BACKUP_DIR" --json
      --keep-daily "$PERSIANA_BACKUP_KEEP_DAILY" --keep-weekly "$PERSIANA_BACKUP_KEEP_WEEKLY")
if [ -n "${PERSIANA_DATABASE_URL:-}" ]; then
  args+=(--database-url "$PERSIANA_DATABASE_URL")
fi

log "backup start (content=$PERSIANA_ROOT/content out=$PERSIANA_BACKUP_DIR keep=${PERSIANA_BACKUP_KEEP_DAILY}daily/${PERSIANA_BACKUP_KEEP_WEEKLY}weekly db=${PERSIANA_DATABASE_URL:+yes})"
summary="$(node scripts/backup.mjs "${args[@]}")"
slot="$(printf '%s' "$summary" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(j.slot)})')"
files="$(printf '%s' "$summary" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(String(j.files))})')"
log "backup ok: slot=$slot files=$files"

# Fail-closed verify: re-hash the snapshot against its manifest before trusting it.
node scripts/restore.mjs --from "$PERSIANA_BACKUP_DIR/$slot" --verify-only >/dev/null
log "verify ok: $slot"

if [ -n "${PERSIANA_AGE_RECIPIENT:-}" ]; then
  if command -v age >/dev/null 2>&1; then
    tar -C "$PERSIANA_BACKUP_DIR" -czf - "$slot" \
      | age -r "$PERSIANA_AGE_RECIPIENT" -o "$PERSIANA_BACKUP_DIR/$slot.tar.gz.age"
    log "encrypted copy: $slot.tar.gz.age"
  else
    log "warning: PERSIANA_AGE_RECIPIENT is set but 'age' is not installed; skipped encryption"
  fi
fi

if [ -n "${PERSIANA_RCLONE_REMOTE:-}" ]; then
  if command -v rclone >/dev/null 2>&1; then
    rclone copy "$PERSIANA_BACKUP_DIR/$slot" "$PERSIANA_RCLONE_REMOTE/snapshots/$slot"
    log "offsite copy: $PERSIANA_RCLONE_REMOTE/snapshots/$slot"
  else
    log "warning: PERSIANA_RCLONE_REMOTE is set but 'rclone' is not installed; skipped offsite copy"
  fi
fi

if [ -d "$LOCKDIR" ]; then rmdir "$LOCKDIR" 2>/dev/null || true; fi
log "backup done: $slot"
