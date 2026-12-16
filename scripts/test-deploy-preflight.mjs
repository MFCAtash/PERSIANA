// node scripts/test-deploy-preflight.mjs — unit tests for scripts/lib/deploy-preflight.mjs + one CLI run
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, gte, markdown, parsePreflightArgs, validateEmail, validateSiteUrl } from './lib/deploy-preflight.mjs';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const greenEnv = {
  DEPLOY_TARGET: 'cloudflare',
  CLOUDFLARE_API_TOKEN: 'tok',
  CLOUDFLARE_ACCOUNT_ID: 'acct',
  CF_PAGES_PROJECT: 'persiana',
  PRODUCTION_SITE_URL: 'https://persiana.example.net',
  CONTACT_EMAIL: 'security@persiana.example.net',
};
const greenFacts = () => ({
  env: { ...greenEnv },
  git: { remote: 'origin', clean: true, branch: 'main' },
  tools: { node: 'v22.1.0', python: '3.12.1', dockerCli: true, compose: true, dockerDaemon: true, gh: true, ghAuth: true },
  compose: { prod: true, staging: true },
  securityTxt: { hasPlaceholder: true },
  online: null,
});

t('validateSiteUrl requires https, a real host and an origin only', () => {
  assert.equal(validateSiteUrl('https://persiana.example.net').ok, true);
  assert.equal(validateSiteUrl('http://persiana.example.net').ok, false);
  assert.equal(validateSiteUrl('https://example.org').ok, false);
  assert.equal(validateSiteUrl('https://persiana.example.net/fa/').ok, false);
  assert.equal(validateSiteUrl('https://persiana.example.net/?x=1').ok, false);
  assert.equal(validateSiteUrl('').ok, false);
  assert.equal(validateSiteUrl('nonsense').ok, false);
});

t('validateEmail rejects placeholders and malformed addresses', () => {
  assert.equal(validateEmail('security@persiana.example.net').ok, true);
  assert.equal(validateEmail('security@example.org').ok, false);
  assert.equal(validateEmail('nope').ok, false);
  assert.equal(validateEmail('a@b').ok, false);
  assert.equal(validateEmail('').ok, false);
});

t('gte compares dotted versions with a leading v', () => {
  assert.equal(gte('v22.1.0', '20.0.0'), true);
  assert.equal(gte('18.0.0', '20.0.0'), false);
  assert.equal(gte('20', '20.0.0'), true);
  assert.equal(gte('20.0.0-rc.1', '20.0.0'), true);
  assert.equal(gte(null, '20'), false);
});

t('all-green facts produce GO', () => {
  const report = evaluate(greenFacts());
  assert.equal(report.go, true);
  assert.equal(report.verdict, 'GO');
  assert.equal(report.summary.fail, 0);
  assert.deepEqual(report.nextActions, []);
});

t('a missing remote is a required failure with a fix', () => {
  const facts = greenFacts();
  facts.git.remote = null;
  const report = evaluate(facts);
  assert.equal(report.go, false);
  assert.equal(report.verdict, 'NO-GO');
  const row = report.rows.find((r) => r.id === 'git-remote');
  assert.equal(row.status, 'fail');
  assert.match(row.fix, /git remote add/);
});

t('a placeholder site URL and contact email both fail', () => {
  const facts = greenFacts();
  facts.env.PRODUCTION_SITE_URL = 'https://example.org';
  facts.env.CONTACT_EMAIL = 'x@example.org';
  const report = evaluate(facts);
  assert.equal(report.rows.find((r) => r.id === 'site-url').status, 'fail');
  assert.equal(report.rows.find((r) => r.id === 'contact-email').status, 'fail');
  assert.notEqual(report.verdict, 'GO');
});

t('an offline Docker daemon blocks a real deploy', () => {
  const facts = greenFacts();
  facts.tools.dockerDaemon = false;
  const report = evaluate(facts);
  assert.equal(report.rows.find((r) => r.id === 'docker-daemon').status, 'fail');
  assert.equal(report.go, false);
});

t('a missing cf token/account/project each fail', () => {
  const facts = greenFacts();
  delete facts.env.CLOUDFLARE_API_TOKEN;
  delete facts.env.CLOUDFLARE_ACCOUNT_ID;
  delete facts.env.CF_PAGES_PROJECT;
  const report = evaluate(facts);
  for (const id of ['cf-token', 'cf-account', 'cf-project']) assert.equal(report.rows.find((r) => r.id === id).status, 'fail', id);
});

t('CF_PAGES_PROJECT is a repository variable, never a secret, in its fix', () => {
  const facts = greenFacts();
  delete facts.env.CF_PAGES_PROJECT;
  const row = evaluate(facts).rows.find((r) => r.id === 'cf-project');
  assert.equal(row.status, 'fail');
  assert.match(row.fix, /gh variable set CF_PAGES_PROJECT/);
  assert.doesNotMatch(row.fix, /gh secret set CF_PAGES_PROJECT/);
  // The other two really are secrets.
  const token = evaluate({ ...greenFacts(), env: { ...greenEnv, CLOUDFLARE_API_TOKEN: '' } }).rows.find((r) => r.id === 'cf-token');
  assert.match(token.fix, /gh secret set CLOUDFLARE_API_TOKEN/);
});

t('repository variables and secrets satisfy the checks even when the local env is empty', () => {
  const facts = greenFacts();
  facts.env = {}; // nothing exported locally — everything lives in the repository
  facts.remote = {
    variables: { DEPLOY_TARGET: 'cloudflare', CF_PAGES_PROJECT: 'persiana', PRODUCTION_SITE_URL: 'https://persiana.example.net', CONTACT_EMAIL: 'security@persiana.example.net' },
    secrets: ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID'],
  };
  const report = evaluate(facts);
  assert.equal(report.go, true, JSON.stringify(report.rows.filter((r) => r.status === 'fail')));
  assert.equal(report.rows.find((r) => r.id === 'cf-token').note, 'set (GitHub secret)');
  assert.equal(report.rows.find((r) => r.id === 'deploy-target').status, 'ok');
});

t('a repository variable is validated by value (a bad one still fails)', () => {
  const facts = greenFacts();
  facts.env = {};
  facts.remote = { variables: { PRODUCTION_SITE_URL: 'https://example.org' }, secrets: [] };
  assert.equal(evaluate(facts).rows.find((r) => r.id === 'site-url').status, 'fail');
});

t('a secret present only in the repository is enough (name, not value)', () => {
  const facts = greenFacts();
  delete facts.env.CLOUDFLARE_API_TOKEN;
  facts.remote = { variables: {}, secrets: ['CLOUDFLARE_API_TOKEN'] };
  assert.equal(evaluate(facts).rows.find((r) => r.id === 'cf-token').status, 'ok');
});

t('an unset deploy target fails (the deploy jobs would silently skip)', () => {
  const facts = greenFacts();
  facts.env.DEPLOY_TARGET = '';
  assert.equal(evaluate(facts).rows.find((r) => r.id === 'deploy-target').status, 'fail');
});

t('online failures with every required check green give the "(optional)" verdict', () => {
  const facts = greenFacts();
  facts.online = { dns: { ok: false, detail: 'ENOTFOUND' }, api: { ok: false, detail: 'ECONNREFUSED' } };
  const report = evaluate(facts);
  assert.equal(report.go, false);
  assert.equal(report.verdict, 'NO-GO (optional)');
  assert.equal(report.rows.find((r) => r.id === 'dns').status, 'fail');
});

t('unknown observations are skip, never a silent pass', () => {
  const report = evaluate({});
  assert.ok(report.rows.every((r) => r.status !== 'ok'));
  assert.equal(report.rows.find((r) => r.id === 'git-clean').status, 'skip');
  assert.equal(report.rows.find((r) => r.id === 'security-txt').status, 'skip');
});

t('markdown lists every row and the next actions', () => {
  const facts = greenFacts();
  facts.git.remote = null;
  const text = markdown(evaluate(facts));
  assert.match(text, /آمادگی اتصال/);
  assert.match(text, /\| repo \| git remote \|/);
  assert.match(text, /## اقدام‌های بعدی/);
});

t('parsePreflightArgs reads the flags', () => {
  assert.deepEqual(parsePreflightArgs(['--json', '--online']), { json: true, md: false, online: true, soft: false, out: 'docs/phase-9/PREFLIGHT.md' });
  assert.equal(parsePreflightArgs(['--soft']).soft, true);
  assert.equal(parsePreflightArgs([], { PERSIANA_PREFLIGHT_OUT: 'x.md' }).out, 'x.md');
});

t('the CLI runs read-only and emits valid JSON with --soft', () => {
  const dir = mkdtempSync(join(tmpdir(), 'persiana-preflight-'));
  try {
    const r = spawnSync(process.execPath, [join(root, 'scripts/deploy-preflight.mjs'), '--json', '--soft'], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PERSIANA_PREFLIGHT_OUT: join(dir, 'PREFLIGHT.md') },
    });
    assert.equal(r.status, 0, r.stderr);
    const report = JSON.parse(r.stdout);
    assert.ok(['GO', 'NO-GO', 'NO-GO (optional)'].includes(report.verdict));
    assert.equal(report.summary.total, report.rows.length);
    assert.equal(existsSync(join(dir, 'PREFLIGHT.md')), false, 'a JSON run must not write the markdown file');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

console.log(`${n} deploy-preflight checks passed`);