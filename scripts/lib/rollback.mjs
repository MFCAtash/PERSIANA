// Pure helpers for scripts/rollback.mjs (no dependencies, no side effects at import).
//
// Rollback is "redeploy the previous release tag". The deploy-production workflow accepts a
// workflow_dispatch input `tag` and checks that tag out, so a rollback is a normal, auditable run of the
// same gate (content gate, export audits, CSP, approval) against an older release — not a special path.

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;

/** Parses v1.2.3 (also 1.2.3 or v1.2.3-rc.1) into numeric parts; returns null for other tags. */
export function parseVersion(tag) {
  const m = SEMVER.exec(String(tag ?? '').trim());
  return m ? { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) } : null;
}

/** Descending semver comparison (newest first); non-version tags sort after every version tag. */
export function compareVersions(a, b) {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  if (!va && !vb) return String(a).localeCompare(String(b));
  if (!va) return 1;
  if (!vb) return -1;
  return vb.major - va.major || vb.minor - va.minor || vb.patch - va.patch;
}

/** Newest-first, version-only tag list. */
export const sortTags = (tags) => tags.filter((tag) => parseVersion(tag)).sort(compareVersions);

/**
 * The release to roll back to: the tag immediately older than `current`. If `current` is unknown, the
 * newest tag older than it is returned (or null when there is nothing older).
 */
export function pickPreviousTag(tags, current) {
  const ordered = sortTags(tags);
  if (!current) return ordered.length > 1 ? ordered[1] : null;
  const index = ordered.indexOf(current);
  if (index >= 0) return ordered[index + 1] ?? null;
  const currentVersion = parseVersion(current);
  if (!currentVersion) return ordered.length > 1 ? ordered[1] : null;
  return ordered.find((tag) => compareVersions(current, tag) < 0) ?? null;
}

/** The exact command that redeploys a tag; `--ref` selects where the workflow file is read from. */
export function rollbackPlan({ tag, workflow = 'deploy-production.yml', ref = 'main', reason = '' }) {
  return {
    tag,
    workflow,
    ref,
    reason,
    cmd: 'gh',
    args: ['workflow', 'run', workflow, '--ref', ref, '-f', `tag=${tag}`],
    display: `gh workflow run ${workflow} --ref ${ref} -f tag=${tag}`,
  };
}

/** CLI options for rollback, from argv + environment. Dry-run is the default; nothing is executed. */
export function parseRollbackArgs(argv, env = {}) {
  const options = { to: '', workflow: env.PERSIANA_ROLLBACK_WORKFLOW || 'deploy-production.yml', ref: env.PERSIANA_ROLLBACK_REF || 'main', current: env.GITHUB_REF_NAME || '', execute: false, list: false, reason: '' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : null;
    const take = (name) => (arg === `--${name}` ? argv[++i] : value);
    if (arg === '--execute') options.execute = true;
    else if (arg === '--list') options.list = true;
    else if (arg === '--dry-run') options.execute = false;
    else if (arg.startsWith('--to')) options.to = take('to') ?? '';
    else if (arg.startsWith('--workflow')) options.workflow = take('workflow') ?? options.workflow;
    else if (arg.startsWith('--ref')) options.ref = take('ref') ?? options.ref;
    else if (arg.startsWith('--current')) options.current = take('current') ?? options.current;
    else if (arg.startsWith('--reason')) options.reason = take('reason') ?? options.reason;
  }
  return options;
}