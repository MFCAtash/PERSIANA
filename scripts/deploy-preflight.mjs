#!/usr/bin/env node
// Deployment preflight — one command that answers "can this machine actually deploy today?".
//
//   npm run deploy:preflight                 # offline checks (git, tools, env, compose)
//   npm run deploy:preflight -- --online     # + DNS and API readiness (network)
//   npm run deploy:preflight -- --json       # machine-readable
//   npm run deploy:preflight -- --md         # also write docs/phase-9/PREFLIGHT.md
//
// It is READ-ONLY: it never pushes, never sets a secret, never builds. It only observes and reports, so a
// red result is a fact about the environment, not a partial action. Exit 1 when a required check fails
// (use --soft for a report that never fails the shell). See docs/phase-9/DEPLOY-CONNECT.fa.md.
import { spawnSync } from 'node:child_process';
import { promises as dns } from 'node:dns';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, markdown, parsePreflightArgs, validateSiteUrl } from './lib/deploy-preflight.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const options = parsePreflightArgs(process.argv.slice(2), process.env);
const win = process.platform === 'win32';

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', shell: win, timeout: opts.timeout ?? 15000, env: opts.env ?? process.env });
  return { ok: r.status === 0, status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
};
const firstLine = (s) => (s || '').split('\n').map((l) => l.trim()).filter(Boolean)[0] ?? null;

// ---- repository ---------------------------------------------------------------
const remotes = run('git', ['remote']);
const remote = remotes.ok ? firstLine(remotes.out) : null;
const status = run('git', ['status', '--porcelain']);
const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
const git = { remote, clean: status.ok ? status.out === '' : null, branch: branch.ok ? firstLine(branch.out) : null };

// ---- local tools --------------------------------------------------------------
const node = process.version;
const py = run('python3', ['--version']);
const python = py.ok ? firstLine(py.out).replace(/^Python\s+/i, '') : (() => { const p = run('python', ['--version']); return p.ok ? firstLine(p.out).replace(/^Python\s+/i, '') : null; })();
const dockerCli = run('docker', ['--version']).ok;
const compose = run('docker', ['compose', 'version']).ok;
const dockerDaemon = dockerCli && run('docker', ['info', '--format', '{{.ServerVersion}}'], { timeout: 20000 }).ok;
const ghBin = run('gh', ['--version']).ok;
const ghAuth = ghBin && run('gh', ['auth', 'status'], { timeout: 20000 }).ok;
const tools = { node, python, dockerCli, compose, dockerDaemon, gh: ghBin, ghAuth };

// ---- compose files (validated with synthetic required values so the *file* is checked) ----
const composeEnv = { ...process.env, PERSIANA_CORS_ORIGINS: process.env.PERSIANA_CORS_ORIGINS || 'https://preflight.invalid', PERSIANA_DB_PASSWORD: process.env.PERSIANA_DB_PASSWORD || 'preflight-only' };
const composeCheck = (file) => {
  if (!dockerCli || !compose) return null;
  return run('docker', ['compose', '-f', file, 'config', '--quiet'], { env: composeEnv }).ok;
};
const composeFacts = dockerCli && compose ? { prod: composeCheck('compose.prod.yml'), staging: composeCheck('compose.staging.yml') } : { prod: null, staging: null };

// ---- security.txt template ----------------------------------------------------
const securityTxtPath = join(root, 'deploy/well-known/security.txt');
const securityTxt = existsSync(securityTxtPath) ? { hasPlaceholder: /example\.(org|com)/.test(readFileSync(securityTxtPath, 'utf8')) } : { hasPlaceholder: null };

// ---- repository settings (variables readable; secrets by name only) -----------
// Following the runbook stores most settings as repository *variables* (`gh variable set`), not in the
// local shell. So when `gh` is authenticated and a remote exists, read them back: a variable's value
// (public) and a secret's name (never its value). This is what makes "I ran the runbook" actually pass.
const remoteConfig = { variables: {}, secrets: [] };
if (ghAuth && remote) {
  const vars = run('gh', ['variable', 'list', '--json', 'name,value'], { timeout: 20000 });
  if (vars.ok) {
    try {
      for (const v of JSON.parse(vars.out)) remoteConfig.variables[v.name] = v.value;
    } catch { /* gh printed a warning before the JSON; leave variables empty */ }
  }
  const secrets = run('gh', ['secret', 'list', '--json', 'name'], { timeout: 20000 });
  if (secrets.ok) {
    try {
      remoteConfig.secrets = JSON.parse(secrets.out).map((s) => s.name);
    } catch { /* ignore */ }
  }
}

// ---- optional online checks ---------------------------------------------------
const env = process.env;
let online = null;
if (options.online) {
  const site = validateSiteUrl(env.PRODUCTION_SITE_URL);
  let dnsResult = { ok: false, detail: 'PRODUCTION_SITE_URL is not a real https origin yet' };
  if (site.ok) {
    try {
      const address = await Promise.race([dns.lookup(new URL(site.value).hostname), new Promise((_, reject) => setTimeout(() => reject(new Error('dns timeout')), 8000))]);
      dnsResult = { ok: true, detail: address.address };
    } catch (error) {
      dnsResult = { ok: false, detail: String(error?.code || error?.message || error) };
    }
  }
  const apiBase = String(env.PERSIANA_API_BASE || '').trim() || (String(env.NEXT_PUBLIC_USE_API || '').toLowerCase() === 'true' ? site.value : '');
  let api = null;
  if (apiBase) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(`${apiBase.replace(/\/$/, '')}/health/ready`, { signal: controller.signal, headers: { 'user-agent': 'persiana-preflight/1.0' } });
      clearTimeout(timer);
      api = { ok: response.ok, detail: `HTTP ${response.status}` };
    } catch (error) {
      api = { ok: false, detail: error?.name === 'AbortError' ? 'timeout' : String(error?.cause?.code || error?.message || error) };
    }
  }
  online = { dns: dnsResult, api };
}

const report = evaluate({ env, git, tools, compose: composeFacts, securityTxt, online, remote: remoteConfig });

if (options.json) {
  console.log(JSON.stringify(report, null, 1));
} else {
  const icon = { ok: 'OK  ', fail: 'FAIL', warn: 'WARN', skip: 'SKIP' };
  console.log(`PERSIANA deploy preflight — ${report.checkedAt}`);
  let group = '';
  for (const r of report.rows) {
    if (r.group !== group) {
      group = r.group;
      console.log(`\n[${group}]`);
    }
    console.log(`  ${icon[r.status]} ${r.name.padEnd(32)} ${r.note}${r.status === 'fail' && r.fix ? `\n         → ${r.fix}` : ''}`);
  }
  const s = report.summary;
  console.log(`\n${report.verdict}: ${s.ok} ok · ${s.fail} fail · ${s.warn} warn · ${s.skip} skip (of ${s.total})`);
  if (report.nextActions.length) {
    console.log('\nNext actions:');
    report.nextActions.forEach((a, i) => console.log(`  ${i + 1}. ${a}`));
  }
}

if (options.md) {
  const out = resolve(root, options.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, markdown(report), 'utf8');
  console.log(`\nwritten ${options.out}`);
}

process.exit(report.go || options.soft ? 0 : 1);