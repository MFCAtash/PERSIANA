#!/usr/bin/env node
// PERSIANA Phase 0 — environment & reachability test (roadmap §9 phase 0, §18).
// Checks local tools and whether npm, GitHub, font hosts, CDNs, Figma, static hosts, Docker/PyPI and UNESCO/Commons are
// reachable FROM THE MACHINE AND NETWORK THAT RUNS IT. Run it on your own computer (and, if you can, from a second
// network, e.g. mobile data, or a friend's connection in the target audience): the answer depends on where it runs.
//   node scripts/check-env.mjs            print a table
//   node scripts/check-env.mjs --write    also write docs/phase-0/env-report.md and env-report.json
//   node scripts/check-env.mjs --timeout 15 --only npm,github
// No dependencies. Uses curl when present (honours HTTPS_PROXY / ALL_PROXY), otherwise Node fetch.
import { execFileSync, spawnSync } from 'node:child_process';
import { promises as dns } from 'node:dns';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const TIMEOUT = Number(opt('timeout', 10));
const ONLY = opt('only', '')?.split(',').filter(Boolean);

const isWin = process.platform === 'win32';
const sh = (cmd, a = []) => {
  try {
    const opts = { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 };
    // npm is a .cmd shim on Windows and cannot be launched directly by execFileSync.
    if (isWin && cmd === 'npm') return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', ['npm', ...a].join(' ')], opts).trim();
    return execFileSync(cmd, a, opts).trim();
  } catch { return null; }
};
const ver = (s) => (s ? (s.match(/\d+(\.\d+){0,2}/) || [''])[0] : null);
const gte = (v, min) => { if (!v) return false; const a = v.split('.').map(Number), b = min.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) > (b[i] || 0)) return true; if ((a[i] || 0) < (b[i] || 0)) return false; } return true; };

/* ---------------- 1. local tools ---------------- */
const pyCandidates = process.env.PERSIANA_PYTHON
  ? [[process.env.PERSIANA_PYTHON, []]]
  : process.platform === 'win32'
    ? [['python', []], ['py', ['-3']], ['python3', []]]
    : [['python3', []], ['python', []]];
let py = null;
for (const [cmd, prefix] of pyCandidates) {
  const out = sh(cmd, [...prefix, '--version']);
  if (out) { py = { cmd, prefix, version: out }; break; }
}
const pyRun = (a) => (py ? sh(py.cmd, [...py.prefix, ...a]) : null);
const pyMod = (m) => pyRun(['-c', `import ${m}; print(getattr(${m}, '__version__', 'ok'))`]);
const local = [
  { id: 'node', name: 'Node.js', need: '>= 20', req: true, v: ver(process.version), ok: gte(ver(process.version), '20.0.0'), fix: 'Install Node 20 or 22 LTS (nvm / fnm / the installer). The repo has .nvmrc.' },
  { id: 'npm', name: 'npm', need: '>= 10', req: true, v: ver(sh('npm', ['-v'])), get ok() { return gte(this.v, '10.0.0'); }, fix: 'Ships with Node 20+. Update: npm i -g npm' },
  { id: 'git', name: 'git', need: '>= 2.30', req: true, v: ver(sh('git', ['--version'])), get ok() { return gte(this.v, '2.30.0'); }, fix: 'Install git.' },
  { id: 'python', name: 'Python 3', need: '>= 3.10', req: true, v: ver(py?.version), get ok() { return gte(this.v, '3.10.0'); }, fix: 'Install Python 3.10+ (scripts/*.py).' },
  { id: 'pillow', name: 'Pillow (py)', need: 'any', req: true, v: pyMod('PIL'), get ok() { return !!this.v; }, fix: 'pip install -r requirements.txt' },
  { id: 'pyyaml', name: 'PyYAML (py)', need: 'any', req: true, v: pyMod('yaml'), get ok() { return !!this.v; }, fix: 'pip install -r requirements.txt' },
  { id: 'fonttools', name: 'fontTools (py)', need: 'any (fonts:build)', req: false, v: pyMod('fontTools'), get ok() { return !!this.v; }, fix: 'pip install -r requirements.txt' },
  { id: 'brotli', name: 'brotli (py)', need: 'for .woff2', req: false, v: pyMod('brotli'), get ok() { return !!this.v; }, fix: 'pip install brotli, then npm run fonts:build and commit the .woff2 files' },
  { id: 'playwright', name: 'Playwright (py)', need: 'optional (rasters/screenshots)', req: false, v: pyMod('playwright'), get ok() { return !!this.v; }, fix: 'pip install playwright && playwright install chromium' },
  { id: 'curl', name: 'curl', need: 'optional (better probes)', req: false, v: ver(sh('curl', ['--version'])), get ok() { return !!this.v; }, fix: 'Optional.' },
  { id: 'docker', name: 'Docker', need: 'Phase 3+ (visual tests)', req: false, v: ver(sh('docker', ['--version'])), get ok() { return !!this.v; }, fix: 'Needed from Phase 3 for Playwright screenshots; not needed in Phase 0.' },
];

/* ---------------- 2. reachability targets ---------------- */
const T = (group, id, name, url, req, purpose) => ({ group, id, name, url, req, purpose });
const targets = [
  T('npm', 'npm-registry', 'npm registry', 'https://registry.npmjs.org/next/latest', true, 'npm install (Phase 3)'),
  T('npm', 'npm-site', 'npmjs.com', 'https://www.npmjs.com/', false, 'package docs'),
  T('github', 'github', 'github.com', 'https://github.com/', true, 'repository, Actions, Pages'),
  T('github', 'github-api', 'api.github.com', 'https://api.github.com/', true, 'gh CLI, Actions API'),
  T('github', 'github-raw', 'raw.githubusercontent.com', 'https://raw.githubusercontent.com/aliftype/amiri/main/README.md', false, 'raw files'),
  T('github', 'ghcr', 'ghcr.io (container registry)', 'https://ghcr.io/v2/', false, 'Phase 9 registry'),
  T('fonts', 'gfonts-css', 'fonts.googleapis.com', 'https://fonts.googleapis.com/css2?family=Playfair+Display&display=swap', true, 'download Playfair Display once, then self-host'),
  T('fonts', 'gfonts-files', 'fonts.gstatic.com', 'https://fonts.gstatic.com/', false, 'font files'),
  T('fonts', 'inter', 'rsms.me (Inter)', 'https://rsms.me/inter/', false, 'Inter download'),
  T('fonts', 'amiri', 'github.com/aliftype/amiri', 'https://github.com/aliftype/amiri', false, 'Amiri upstream'),
  T('fonts', 'lateef', 'software.sil.org (Lateef)', 'https://software.sil.org/lateef/', false, 'Lateef upstream'),
  T('cdn', 'jsdelivr', 'cdn.jsdelivr.net', 'https://cdn.jsdelivr.net/npm/react/package.json', false, 'CDN (dev only; production self-hosts)'),
  T('cdn', 'cdnjs', 'cdnjs.cloudflare.com', 'https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js', false, 'CDN'),
  T('cdn', 'unpkg', 'unpkg.com', 'https://unpkg.com/react/package.json', false, 'CDN'),
  T('design', 'figma', 'figma.com', 'https://www.figma.com/', true, 'Figma file (phase 2.6)'),
  T('design', 'figma-api', 'api.figma.com', 'https://api.figma.com/', false, 'plugins / API'),
  T('host', 'cf-pages', 'Cloudflare dashboard', 'https://dash.cloudflare.com/', false, 'static host candidate'),
  T('host', 'cf-docs', 'developers.cloudflare.com', 'https://developers.cloudflare.com/pages/', false, 'docs for the host candidate'),
  T('host', 'vercel', 'vercel.com', 'https://vercel.com/', false, 'static host candidate'),
  T('host', 'netlify', 'netlify.com', 'https://app.netlify.com/', false, 'static host candidate'),
  T('host', 'gh-pages', 'GitHub Pages (any *.github.io)', 'https://pages.github.com/', false, 'static host candidate / mirror'),
  T('tools', 'pypi', 'pypi.org', 'https://pypi.org/simple/pillow/', true, 'pip install'),
  T('tools', 'docker-hub', 'Docker Hub registry', 'https://registry-1.docker.io/v2/', false, 'Phase 3+ images'),
  T('content', 'unesco', 'whc.unesco.org', 'https://whc.unesco.org/en/list/114/', false, 'C2: match identity with UNESCO'),
  T('content', 'commons', 'commons.wikimedia.org', 'https://commons.wikimedia.org/wiki/Category:Persepolis', false, 'licensed photos'),
].filter((t) => !ONLY?.length || ONLY.includes(t.group) || ONLY.includes(t.id));

const hasCurl = !!sh('curl', ['--version']);

async function probe(t) {
  const host = new URL(t.url).hostname;
  const r = { ...t, host, dns: null, status: null, ms: null, error: null, verdict: 'FAIL' };
  const t0 = Date.now();
  try { const a = await Promise.race([dns.lookup(host), new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('dns timeout'), { code: 'ETIMEDOUT' })), TIMEOUT * 1000))]); r.dns = a.address; }
  catch (e) { r.error = `DNS ${e.code || e.message}`; return r; }
  try {
    if (hasCurl) {
      const p = spawnSync('curl', ['-sS', '-L', '--max-redirs', '5', '-o', '/dev/null', '-m', String(TIMEOUT), '-A', 'persiana-env-check/1.0', '-w', '%{http_code} %{time_total}', t.url], { encoding: 'utf8' });
      const [code, secs] = (p.stdout || '').trim().split(' ');
      r.status = Number(code) || null; r.ms = Math.round(parseFloat(secs || '0') * 1000);
      if (!r.status) r.error = (p.stderr || '').split('\n')[0].replace(/^curl: \(\d+\) /, '') || 'no response';
    } else {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), TIMEOUT * 1000);
      const res = await fetch(t.url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'persiana-env-check/1.0' } });
      clearTimeout(to); r.status = res.status; r.ms = Date.now() - t0;
    }
  } catch (e) { r.error = e.name === 'AbortError' ? 'timeout' : (e.cause?.code || e.message); }
  if (r.status) {
    // 401/403/405 on API roots are normal (reached the server). 451 = blocked for legal reasons; 403 on a public page may be geo-block.
    if (r.status === 451) r.verdict = 'BLOCKED';
    else if (r.status >= 200 && r.status < 400) r.verdict = 'OK';
    else if ([401, 403, 404, 405].includes(r.status)) r.verdict = ['api', 'ghcr', 'docker-hub', 'figma-api', 'gfonts-files'].some((k) => t.id.includes(k)) ? 'OK' : 'CHECK';
    else r.verdict = 'FAIL';
  }
  return r;
}

async function pool(items, n, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } })); return out; }

console.log(`PERSIANA environment check — ${new Date().toISOString()}\nhost: ${os.platform()} ${os.release()} · node ${process.version} · probes via ${hasCurl ? 'curl' : 'node fetch'} · timeout ${TIMEOUT}s\n`);
console.log('LOCAL TOOLS');
for (const l of local) console.log(`  ${l.ok ? '✔' : l.req ? '✘' : '·'} ${l.name.padEnd(18)} ${String(l.v ?? 'not found').padEnd(10)} (${l.need})${l.ok ? '' : '  → ' + l.fix}`);

console.log('\nREACHABILITY (from this machine/network)');
const results = await pool(targets, 6, probe);
for (const r of results) console.log(`  ${r.verdict === 'OK' ? '✔' : r.verdict === 'CHECK' ? '?' : r.req ? '✘' : '✘'} ${r.group.padEnd(8)} ${r.name.padEnd(34)} ${r.verdict.padEnd(7)} ${r.status ?? '-'} ${r.ms != null ? r.ms + 'ms' : ''} ${r.error ? '[' + r.error + ']' : ''}${r.req ? '  (required)' : ''}`);

const reqLocalFail = local.filter((l) => l.req && !l.ok);
const reqNetFail = results.filter((r) => r.req && r.verdict !== 'OK');
const optNetFail = results.filter((r) => !r.req && r.verdict !== 'OK');
console.log(`\nSUMMARY: local required failing: ${reqLocalFail.length} · network required failing: ${reqNetFail.length} · optional not reachable: ${optNetFail.length}`);
if (reqNetFail.length || optNetFail.length) console.log('If something is blocked: see docs/phase-0/PREREQUISITES.md §6 (mirrors, VPN/proxy, alternatives).');

if (flag('write')) {
  const dir = resolve(ROOT, 'docs/phase-0'); mkdirSync(dir, { recursive: true });
  const md = [`# Environment & reachability report`, '', `- Date: ${new Date().toISOString()}`, `- Machine: ${os.platform()} ${os.release()} (${os.arch()}) · Node ${process.version} · probes via ${hasCurl ? 'curl' : 'node fetch'}`, `- **This report is valid only for the network it was run on.** Run it again from a second network (mobile data / another ISP) and keep both reports.`, '', '## Local tools', '', '| Tool | Found | Needed | Status |', '|---|---|---|---|', ...local.map((l) => `| ${l.name} | ${l.v ?? '—'} | ${l.need} | ${l.ok ? 'OK' : l.req ? '**MISSING**' : 'optional'} |`), '', '## Reachability', '', '| Group | Service | Required | Result | HTTP | ms | Note |', '|---|---|---|---|---|---|---|', ...results.map((r) => `| ${r.group} | ${r.name} | ${r.req ? 'yes' : 'no'} | ${r.verdict} | ${r.status ?? '—'} | ${r.ms ?? '—'} | ${r.error ?? r.purpose} |`), '', `Required failing: local ${reqLocalFail.length}, network ${reqNetFail.length}.`, '', 'Use this for ADR-0009 (host decision): a host marked FAIL/BLOCKED here is not a safe primary choice for this network.', ''].join('\n');
  writeFileSync(resolve(dir, 'env-report.md'), md);
  writeFileSync(resolve(dir, 'env-report.json'), JSON.stringify({ date: new Date().toISOString(), platform: `${os.platform()} ${os.release()}`, node: process.version, local: local.map(({ id, name, v, ok, req }) => ({ id, name, v, ok, req })), network: results }, null, 2));
  console.log('written: docs/phase-0/env-report.md, env-report.json');
}
process.exit(reqLocalFail.length || reqNetFail.length ? 1 : 0);
