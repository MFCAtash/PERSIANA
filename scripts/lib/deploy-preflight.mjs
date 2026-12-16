// Pure logic for scripts/deploy-preflight.mjs (no dependencies, no side effects at import).
//
// `evaluate(facts)` turns *gathered observations* into one honest table of checks and a single go/no-go.
// The CLI does the I/O (git, docker, gh, DNS); this module only decides, so every rule is unit-testable
// without a remote, a token or a Docker daemon.

const PLACEHOLDER_HOSTS = new Set(['example.org', 'example.com', 'www.example.org', 'www.example.com', 'localhost', '127.0.0.1', '0.0.0.0']);

/** True when a hostname is a real, public, non-placeholder domain. */
export function isRealHost(hostname) {
  const host = String(hostname ?? '').trim().toLowerCase();
  if (!host || PLACEHOLDER_HOSTS.has(host)) return false;
  if (!host.includes('.')) return false;
  if (/\.(test|invalid|localhost|local|example)$/.test(host)) return false;
  return true;
}

/** Validates the public site URL: https, a real host, no query/hash. */
export function validateSiteUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: 'not a URL' };
  }
  if (url.protocol !== 'https:') return { ok: false, reason: 'must be https' };
  if (url.search || url.hash) return { ok: false, reason: 'no query/hash allowed' };
  if (url.pathname !== '/' && url.pathname !== '') return { ok: false, reason: 'must be an origin, not a sub-path' };
  if (!isRealHost(url.hostname)) return { ok: false, reason: `placeholder or local host: ${url.hostname}` };
  return { ok: true, value: url.origin };
}

/** Validates a disclosure address: one @, a real domain, no placeholder TLD/host. */
export function validateEmail(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  const m = /^[^\s@]+@([^\s@.]+(?:\.[^\s@.]+)+)$/.exec(raw);
  if (!m) return { ok: false, reason: 'not an email address' };
  if (!isRealHost(m[1])) return { ok: false, reason: `placeholder or local domain: ${m[1]}` };
  return { ok: true, value: raw };
}

/** Compares dotted versions (1.2.3), ignoring a leading v and any pre-release suffix. */
export function gte(found, min) {
  const parse = (v) => String(v ?? '').replace(/^v/, '').split(/[-+]/)[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const a = parse(found);
  const b = parse(min);
  if (a.length === 0 || Number.isNaN(a[0])) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return true;
}

const row = (id, group, name, status, note, fix = null, required = false) => ({ id, group, name, status, note, fix, required });

/**
 * facts: {
 *   env, git, tools, compose, securityTxt, online,
 *   remote: { variables: { NAME: value }, secrets: [NAME] }   // repository settings read via gh
 * }
 * Every field may be missing; a missing observation is reported as `skip`, never assumed to pass.
 */
export function evaluate(facts = {}) {
  const env = facts.env ?? {};
  const git = facts.git ?? {};
  const tools = facts.tools ?? {};
  const compose = facts.compose ?? {};
  const online = facts.online ?? null;
  const rows = [];

  // ---- repository -------------------------------------------------------------
  rows.push(
    git.remote
      ? row('git-remote', 'repo', 'git remote', 'ok', `${git.remote}${git.branch ? ` (branch ${git.branch})` : ''}`, null, true)
      : row('git-remote', 'repo', 'git remote', 'fail', 'no remote configured', 'git remote add origin <url>  (or `gh repo create --source=. --push`)', true),
  );
  if (git.clean === true) rows.push(row('git-clean', 'repo', 'working tree', 'ok', 'clean'));
  else if (git.clean === false) rows.push(row('git-clean', 'repo', 'working tree', 'warn', 'uncommitted changes', 'commit or stash before tagging a release'));
  else rows.push(row('git-clean', 'repo', 'working tree', 'skip', 'unknown'));

  // ---- local tools ------------------------------------------------------------
  rows.push(
    tools.node && gte(tools.node, '20.0.0')
      ? row('node', 'tools', 'Node.js ≥ 20', 'ok', tools.node, null, true)
      : row('node', 'tools', 'Node.js ≥ 20', 'fail', tools.node ?? 'not found', 'install Node 20/22 LTS', true),
  );
  rows.push(
    tools.python
      ? row('python', 'tools', 'Python 3 ≥ 3.10', 'ok', tools.python, null, true)
      : row('python', 'tools', 'Python 3 ≥ 3.10', 'fail', 'not found', 'install Python 3.10+', true),
  );
  rows.push(
    tools.dockerCli && tools.compose
      ? row('docker-cli', 'tools', 'docker + compose', 'ok', 'CLI present', null, true)
      : row('docker-cli', 'tools', 'docker + compose', 'fail', tools.dockerCli ? 'compose plugin missing' : 'docker not found', 'install Docker Desktop / docker compose', true),
  );
  rows.push(
    tools.dockerDaemon
      ? row('docker-daemon', 'tools', 'Docker daemon', 'ok', 'reachable', null, true)
      : row('docker-daemon', 'tools', 'Docker daemon', 'fail', 'not reachable', 'start Docker Desktop (or the docker service); the image build and compose stack need it', true),
  );
  rows.push(
    tools.gh && tools.ghAuth
      ? row('gh', 'tools', 'GitHub CLI (authenticated)', 'ok', 'ready', null, true)
      : row('gh', 'tools', 'GitHub CLI (authenticated)', 'fail', tools.gh ? 'not logged in' : 'gh not found', 'gh auth login  (or set the secrets/variables by hand)', true),
  );

  // ---- deploy target + Cloudflare ---------------------------------------------
  // A setting may live in the local environment *or* in the repository: variables are readable through
  // `gh variable list --json name,value`, secrets only by name (`gh secret list`). Local env wins, then
  // the repository fills the gaps. Without a remote/unauthenticated `gh`, `facts.remote` is empty and we
  // fall back to the honest "missing" with the exact command to run.
  const remoteVars = facts.remote?.variables ?? {};
  const remoteSecrets = new Set(facts.remote?.secrets ?? []);
  const cfg = { ...remoteVars, ...env };
  const target = String(cfg.DEPLOY_TARGET ?? '').trim();
  rows.push(
    target === 'cloudflare'
      ? row('deploy-target', 'deploy', 'DEPLOY_TARGET', 'ok', 'cloudflare', null, true)
      : row('deploy-target', 'deploy', 'DEPLOY_TARGET', 'fail', target ? `"${target}"` : 'unset', 'gh variable set DEPLOY_TARGET --body cloudflare  (a repository variable; the deploy jobs only run then)', true),
  );
  const secret = (id, name) =>
    rows.push(
      env[name] || remoteSecrets.has(name)
        ? row(id, 'deploy', name, 'ok', env[name] ? 'set (local env)' : 'set (GitHub secret)', null, true)
        : row(id, 'deploy', name, 'fail', 'missing', `gh secret set ${name}  (see docs/phase-9/DEPLOY-CONNECT.fa.md)`, true),
    );
  secret('cf-token', 'CLOUDFLARE_API_TOKEN');
  secret('cf-account', 'CLOUDFLARE_ACCOUNT_ID');
  rows.push(
    cfg.CF_PAGES_PROJECT
      ? row('cf-project', 'deploy', 'CF_PAGES_PROJECT', 'ok', 'set', null, true)
      : row('cf-project', 'deploy', 'CF_PAGES_PROJECT', 'fail', 'missing', 'gh variable set CF_PAGES_PROJECT --body <pages-project>  (a repository *variable*, not a secret)', true),
  );

  // ---- domain + contact --------------------------------------------------------
  const site = validateSiteUrl(cfg.PRODUCTION_SITE_URL);
  rows.push(
    site.ok
      ? row('site-url', 'host', 'PRODUCTION_SITE_URL', 'ok', site.value, null, true)
      : row('site-url', 'host', 'PRODUCTION_SITE_URL', 'fail', site.reason, 'gh variable set PRODUCTION_SITE_URL --body https://your-domain  (the final https origin, not example.org)', true),
  );
  const mail = validateEmail(cfg.CONTACT_EMAIL);
  rows.push(
    mail.ok
      ? row('contact-email', 'host', 'CONTACT_EMAIL', 'ok', mail.value, null, true)
      : row('contact-email', 'host', 'CONTACT_EMAIL', 'fail', mail.reason, 'gh variable set CONTACT_EMAIL --body security@your-domain  (a monitored disclosure address; security.txt uses it)', true),
  );

  // ---- deploy assets / security.txt -------------------------------------------
  if (facts.securityTxt?.hasPlaceholder === true) {
    rows.push(row('security-txt', 'assets', 'security.txt placeholders', 'ok', 'template only — production fills Contact/Canonical', 'the production job fails if placeholders are still shipped'));
  } else if (facts.securityTxt?.hasPlaceholder === false) {
    rows.push(row('security-txt', 'assets', 'security.txt placeholders', 'warn', 'template not found or already filled', 'check deploy/well-known/security.txt'));
  } else {
    rows.push(row('security-txt', 'assets', 'security.txt placeholders', 'skip', 'unknown'));
  }

  // ---- compose ----------------------------------------------------------------
  const composeCheck = (id, file, value) =>
    rows.push(
      value === true
        ? row(id, 'compose', file, 'ok', 'valid', null, false)
        : value === false
          ? row(id, 'compose', file, 'fail', 'docker compose config failed', `docker compose -f ${file} config`, false)
          : row(id, 'compose', file, 'skip', 'not run (docker daemon offline?)'),
    );
  composeCheck('compose-prod', 'compose.prod.yml', compose.prod);
  composeCheck('compose-staging', 'compose.staging.yml', compose.staging);

  // ---- optional online checks --------------------------------------------------
  if (online === null) {
    rows.push(row('dns', 'online', 'DNS resolves the site', 'skip', 'run with --online'));
    rows.push(row('api', 'online', 'API readiness', 'skip', 'run with --online'));
  } else {
    rows.push(
      online.dns?.ok
        ? row('dns', 'online', 'DNS resolves the site', 'ok', online.dns.detail ?? 'ok')
        : row('dns', 'online', 'DNS resolves the site', 'fail', online.dns?.detail ?? 'no answer', 'set the DNS record the host shows (and wait for propagation)', false),
    );
    if (online.api === null || online.api === undefined) {
      rows.push(row('api', 'online', 'API readiness', 'skip', 'NEXT_PUBLIC_USE_API / PERSIANA_API_BASE unset'));
    } else {
      rows.push(
        online.api.ok
          ? row('api', 'online', 'API readiness', 'ok', online.api.detail ?? 'ok')
          : row('api', 'online', 'API readiness', 'fail', online.api.detail ?? 'unreachable', 'start the API (compose.staging/prod) or unset NEXT_PUBLIC_USE_API for a static-only build', false),
      );
    }
  }

  // ---- go / no-go --------------------------------------------------------------
  const fails = rows.filter((r) => r.status === 'fail');
  const requiredFails = fails.filter((r) => r.required);
  const warns = rows.filter((r) => r.status === 'warn');
  const skips = rows.filter((r) => r.status === 'skip');
  const go = requiredFails.length === 0 && fails.length === 0;
  return {
    checkedAt: facts.checkedAt ?? new Date().toISOString(),
    rows,
    summary: { total: rows.length, ok: rows.filter((r) => r.status === 'ok').length, fail: fails.length, warn: warns.length, skip: skips.length },
    go,
    // "go" needs every required check; optional failures still block a *deploy* but are reported apart.
    verdict: go ? 'GO' : requiredFails.length ? 'NO-GO' : 'NO-GO (optional)',
    nextActions: [...new Set(fails.map((r) => r.fix).filter(Boolean))],
  };
}

/** Markdown report for docs/phase-9/PREFLIGHT.md. */
export function markdown(report) {
  const s = report.summary;
  const icon = { ok: '✅', fail: '⛔', warn: '⚠️', skip: '⏭️' };
  const lines = [
    '# آمادگی اتصال و استقرار (تولید خودکار)',
    '',
    `اجرا: \`npm run deploy:preflight\` · نسخهٔ ماشینی: \`npm run deploy:preflight -- --json\` · تاریخ: ${report.checkedAt}`,
    '',
    `**${report.verdict}** — ${s.ok} سالم · ${s.fail} ناموفق · ${s.warn} هشدار · ${s.skip} رد‌شده (از ${s.total})`,
    '',
    '| گروه | بررسی | وضعیت | توضیح | راه‌حل |',
    '|---|---|---|---|---|',
  ];
  for (const r of report.rows) lines.push(`| ${r.group} | ${r.name} | ${icon[r.status] ?? r.status} | ${r.note} | ${r.fix ?? ''} |`);
  if (report.nextActions.length) {
    lines.push('', '## اقدام‌های بعدی (به ترتیب)', '');
    report.nextActions.forEach((a, i) => lines.push(`${i + 1}. ${a}`));
  } else {
    lines.push('', 'همهٔ بررسی‌های لازم سبز است.');
  }
  lines.push('', '> این فایل چیزی را «انجام‌شده» نمی‌نویسد؛ فقط واقعیت محیط را گزارش می‌دهد. جزئیات: `docs/phase-9/DEPLOY-CONNECT.fa.md`.', '');
  return lines.join('\n');
}

/** CLI options. `--online` opts into DNS/HTTP checks; `--no-fail` keeps exit 0 for reports/tests. */
export function parsePreflightArgs(argv, env = {}) {
  const has = (name) => argv.includes(`--${name}`);
  return {
    json: has('json'),
    md: has('md'),
    online: has('online'),
    soft: has('soft') || has('no-fail'),
    out: env.PERSIANA_PREFLIGHT_OUT || 'docs/phase-9/PREFLIGHT.md',
  };
}