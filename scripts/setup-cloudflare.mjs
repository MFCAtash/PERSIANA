#!/usr/bin/env node
// Step B11 helper — wires the PR-preview workflow (.github/workflows/deploy-preview.yml) to Cloudflare Pages.
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… CF_PAGES_PROJECT=persiana node scripts/setup-cloudflare.mjs [--repo owner/name]
// With the GitHub CLI (`gh auth login` done) it sets the two secrets and two variables. Secrets are read from the
// environment and passed to gh via stdin — never written to disk or printed. Without gh it prints the exact manual steps.
import { spawnSync } from 'node:child_process';
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, CF_PAGES_PROJECT: project } = process.env;
const repoArg = process.argv.indexOf('--repo');
const repo = repoArg > -1 ? process.argv[repoArg + 1] : undefined;
const win = process.platform === 'win32';
const missing = Object.entries({ CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, CF_PAGES_PROJECT: project }).filter(([, v]) => !v).map(([k]) => k);
const gh = spawnSync('gh', ['--version'], { shell: win }).status === 0;
const manual = () => console.log(`Manual setup (GitHub → Settings → Secrets and variables → Actions):
  Secrets:   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
  Variables: DEPLOY_TARGET=cloudflare, CF_PAGES_PROJECT=<your Pages project name>
Token permission: Account → Cloudflare Pages → Edit. Then open a pull request.`);
if (missing.length) { console.error(`Missing environment variable(s): ${missing.join(', ')}\n`); manual(); process.exit(1); }
if (!gh) { console.log('GitHub CLI not found.\n'); manual(); process.exit(0); }
const base = repo ? ['-R', repo] : [];
const set = (kind, name, value) => {
  const r = spawnSync('gh', [kind, 'set', name, ...base], { input: value, encoding: 'utf8', shell: win });
  console.log(`${r.status === 0 ? '✔' : '✘'} ${kind} ${name}${r.status === 0 ? '' : `\n${r.stderr}`}`);
  return r.status === 0;
};
const ok = [set('secret', 'CLOUDFLARE_API_TOKEN', token), set('secret', 'CLOUDFLARE_ACCOUNT_ID', account), set('variable', 'DEPLOY_TARGET', 'cloudflare'), set('variable', 'CF_PAGES_PROJECT', project)].every(Boolean);
console.log(ok ? '\nDone. Open a PR: deploy-preview.yml will deploy it and comment the URL (noindex).' : '\nSome settings failed — see above or use the manual steps.');
if (!ok) manual();
process.exit(ok ? 0 : 1);
