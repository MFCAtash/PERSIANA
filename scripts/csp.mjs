#!/usr/bin/env node
// CSP for the static export.   node scripts/csp.mjs [--write] [--mode=report-only|enforce] [--strict-hashes]
//   (no flag)       audit: counts inline scripts/styles in apps/web/out and says whether hash-based CSP is feasible
//   --write         write apps/web/out/_headers = deploy/cloudflare-pages/_headers with the CSP line replaced
//   --strict-hashes per-page script hashes instead of 'unsafe-inline' (only if the audit says it fits the host's limits)
// Default policy (ADR-0015): everything 'self'; scripts allow 'unsafe-inline' until hashes are proven to fit; ENFORCED from the release-hardening step (`--mode=report-only` builds the observation variant).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashOf, headersLimits, inlineScripts, inlineStyles, policy } from './lib/csp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'apps/web/out');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const mode = arg('mode') ?? 'enforce';
const strict = process.argv.includes('--strict-hashes');
if (!existsSync(OUT)) { console.error('apps/web/out is missing: run `npm run build` first.'); process.exit(1); }
const walk = (p, out = []) => { for (const n of readdirSync(p)) { const f = join(p, n); statSync(f).isDirectory() ? walk(f, out) : f.endsWith('.html') && out.push(f); } return out; };

const pages = walk(OUT).map((f) => { const h = readFileSync(f, 'utf8'); return { path: '/' + relative(OUT, f).replace(/index\.html$/, '').replace(/\.html$/, ''), scripts: inlineScripts(h), styles: inlineStyles(h) }; });
const all = new Set(pages.flatMap((p) => p.scripts.map(hashOf)));
const perPageMax = Math.max(...pages.map((p) => new Set(p.scripts.map(hashOf)).size));
const styleTags = pages.reduce((n, p) => n + p.styles.length, 0);
console.log(`${pages.length} pages · ${all.size} distinct inline script hashes · max ${perPageMax} per page · ${styleTags} inline <style> tags`);

const rules = pages.map((p) => `${p.path}\n  ${policy({ scriptHashes: [...new Set(p.scripts.map(hashOf))], mode }).header}: ${policy({ scriptHashes: [...new Set(p.scripts.map(hashOf))], mode }).value}`);
const lim = headersLimits(rules.map((r) => r.split('\n')[1]).concat(rules.map((r) => r.split('\n')[0])));
console.log(strict || lim.length === 0 ? (lim.length ? `strict-hashes would NOT fit the host: ${lim.slice(0, 3).join('; ')}` : 'strict-hashes fits the host limits (per-page rules)') : `strict-hashes would NOT fit the host: ${lim.slice(0, 3).join('; ')}`);
if (styleTags > 0) console.log('note: inline <style> tags exist → style-src needs hashes for them (not generated here)');

if (process.argv.includes('--write')) {
  const tpl = readFileSync(join(root, 'deploy/cloudflare-pages/_headers'), 'utf8');
  const { header, value } = policy({ mode });
  let body;
  if (strict) {
    if (lim.length) { console.error('refusing --strict-hashes: does not fit the host limits'); process.exit(1); }
    body = tpl.replace(/^\s*Content-Security-Policy(?:-Report-Only)?:.*$/m, '') + '\n' + rules.join('\n') + '\n';
  } else {
    body = tpl.replace(/^(\s*)Content-Security-Policy(?:-Report-Only)?:.*$/m, `$1${header}: ${value}`);
  }
  writeFileSync(join(OUT, '_headers'), body);
  console.log(`wrote apps/web/out/_headers (${header}${strict ? ', per-page script hashes' : ", script-src 'unsafe-inline'"})`);
}
