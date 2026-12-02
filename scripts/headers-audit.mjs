#!/usr/bin/env node
// Security-header parity audit (ADR-0017).   node scripts/headers-audit.mjs [--out]
//   checks deploy/cloudflare-pages/_headers and deploy/nginx/persiana.conf against scripts/lib/headers.mjs (+ the CSP of scripts/lib/csp.mjs)
//   --out   also checks apps/web/out/_headers (the file `npm run csp:write` produces) when it exists
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditHeaders, nginxInheritanceProblems, parseHeadersFile, parseNginxHeaders } from './lib/headers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const targets = [
  ['deploy/cloudflare-pages/_headers', (t) => parseHeadersFile(t), {}],
  ['deploy/nginx/persiana.conf', (t) => parseNginxHeaders(t + '\n' + read('deploy/nginx/security-headers.conf')), {}],
];
// `csp:write --strict-hashes` moves the CSP into per-page rules, so the /* block of the built file may legitimately have none
if (process.argv.includes('--out') && existsSync(join(root, 'apps/web/out/_headers'))) targets.push(['apps/web/out/_headers', (t) => parseHeadersFile(t), { requireCsp: false }]);

let problems = [];
for (const [file, parse, opts] of targets) problems = problems.concat(auditHeaders(parse(read(file)), file, opts));
problems = problems.concat(nginxInheritanceProblems(read('deploy/nginx/persiana.conf'), 'deploy/nginx/persiana.conf'));
if (problems.length) { problems.forEach((p) => console.error('FAIL', p)); console.error(`${problems.length} problem(s)`); process.exit(1); }
console.log(`${targets.length} header file(s) match scripts/lib/headers.mjs, 0 problem(s)`);
