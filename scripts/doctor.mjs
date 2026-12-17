#!/usr/bin/env node
// Preflight: is this machine ready for `npm run first-run`?   node scripts/doctor.mjs
// Required tools fail the run; optional ones only warn and say which step they unlock.
import { spawnSync } from 'node:child_process';
import { existsSync, statfsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const win = process.platform === 'win32';
// .cmd/.bat shims (npm.cmd on Windows) need a shell; passing a single command string avoids Node's
// DEP0190 warning and keeps arguments such as Python's `-c` code properly quoted.
const isShellCmd = (cmd) => win && /\.(cmd|bat)$/i.test(cmd);
const run = (cmd, args) => {
  const r = isShellCmd(cmd)
    ? spawnSync([cmd, ...args].join(' '), { encoding: 'utf8', shell: true })
    : spawnSync(cmd, args, { encoding: 'utf8' });
  return r.status === 0 ? `${r.stdout}${r.stderr}`.trim().split('\n')[0] : null;
};
const ver = (s) => (s?.match(/(\d+)\.(\d+)(?:\.(\d+))?/) ?? []).slice(1).map(Number);
const gte = (v, min) => { for (let i = 0; i < min.length; i++) { if ((v[i] ?? 0) > min[i]) return true; if ((v[i] ?? 0) < min[i]) return false; } return true; };

const checks = [];
const add = (name, ok, detail, { required = true, hint = '' } = {}) => checks.push({ name, ok, detail, required, hint });

const node = process.versions.node;
add('Node ≥ 20.9 (22 recommended, .nvmrc)', gte(ver(node), [20, 9]), `v${node}${gte(ver(node), [22, 0]) ? '' : ' — works, CI uses 22'}`, { hint: 'Install Node 22 LTS (nvm / fnm / nodejs.org).' });
const npm = run(win ? 'npm.cmd' : 'npm', ['-v']);
add('npm', !!npm, npm ?? 'not found', { hint: 'Comes with Node.' });
let py = null; let pyCmd = null;
for (const candidate of (win ? ['python', 'python3', 'py'] : ['python3', 'python'])) {
  const out = run(candidate, ['--version']);
  if (out) { py = out; pyCmd = candidate; break; }
}
add('Python ≥ 3.12 (fixtures, contract checks)', !!py && gte(ver(py), [3, 12]), py ?? 'not found', { hint: 'Needed by api:fixtures and content:validate.' });
const pyDeps = pyCmd ? run(pyCmd, ['-c', 'import PIL, yaml, fontTools, playwright; print("ok")']) : null;
add('Python packages (pip install -r requirements.txt)', pyDeps === 'ok', pyDeps === 'ok' ? 'Pillow, PyYAML, fonttools, Playwright' : 'missing', { hint: 'pip install -r requirements.txt' });
const git = run('git', ['--version']);
add('git', !!git, git ?? 'not found', { required: false, hint: 'Needed to commit package-lock.json and baselines.' });
const docker = run('docker', ['--version']);
add('Docker (visual baselines, step B9)', !!docker, docker ?? 'not found', { required: false, hint: 'Only for `sh scripts/e2e-docker.sh --update`. Everything else works without it.' });
const dockerUp = docker ? run('docker', ['info', '--format', '{{.ServerVersion}}']) : null;
if (docker) add('Docker daemon running', !!dockerUp, dockerUp ?? 'not reachable', { required: false, hint: 'Start Docker Desktop / the service.' });
const gh = run('gh', ['--version']);
add('GitHub CLI (setup-cloudflare.mjs can set secrets for you)', !!gh, gh ?? 'not found', { required: false, hint: 'Optional: https://cli.github.com' });
add('package-lock.json present (CI uses npm ci)', existsSync(join(root, 'package-lock.json')), existsSync(join(root, 'package-lock.json')) ? 'yes' : 'not yet — first `npm install` creates it; commit it', { required: false });
add('node_modules installed', existsSync(join(root, 'node_modules')), existsSync(join(root, 'node_modules')) ? 'yes' : 'not yet (step A1)', { required: false });
try { const s = statfsSync(root); const gb = (s.bavail * s.bsize) / 1e9; add('Free disk ≥ 3 GB', gb >= 3, `${gb.toFixed(1)} GB`, { hint: 'node_modules + Playwright browsers + build.' }); } catch { /* statfs unsupported */ }

// network: registry reachable? (the single most common blocker for first install)
let net = false; let netDetail = '';
try {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  const registry = (run(win ? 'npm.cmd' : 'npm', ['config', 'get', 'registry']) ?? 'https://registry.npmjs.org/').replace(/\/?$/, '/');
  netDetail = registry;
  const res = await fetch(`${registry}next`, { method: 'HEAD', signal: ctl.signal }); clearTimeout(t);
  net = res.ok; netDetail = `${registry} → HTTP ${res.status}`;
} catch (e) { netDetail = `${netDetail} → ${String(e.cause?.code ?? e.name ?? e)}`; }
add('configured npm registry reachable', net, netDetail, { hint: 'Set a mirror: npm config set registry <mirror-url>  (see docs/phase-0 env-report).' });

let bad = 0;
for (const c of checks) {
  const mark = c.ok ? '✔' : c.required ? '✘' : '!';
  console.log(`${mark} ${c.name} — ${c.detail}${!c.ok && c.hint ? `\n    → ${c.hint}` : ''}`);
  if (!c.ok && c.required) bad++;
}
console.log(bad ? `\n${bad} required check(s) failed — fix them, then run npm run first-run.` : '\nReady: npm run first-run');
process.exit(bad ? 1 : 0);
