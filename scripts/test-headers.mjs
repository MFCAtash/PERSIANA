// node scripts/test-headers.mjs — unit tests for scripts/lib/headers.mjs (no dependencies)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditHeaders, expectedHeaders, nginxInheritanceProblems, parseHeadersFile, parseNginxHeaders, SECURITY_HEADERS } from './lib/headers.mjs';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const full = () => new Map(Object.entries(expectedHeaders()));

t('expected set has HSTS, COOP, CORP and a CSP, and no preload', () => {
  const e = expectedHeaders();
  for (const k of ['Strict-Transport-Security', 'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy', 'X-Content-Type-Options', 'Content-Security-Policy-Report-Only']) assert.ok(k in e, k);
  assert.doesNotMatch(SECURITY_HEADERS['Strict-Transport-Security'], /preload/);
});
t('enforce mode swaps the CSP header name only', () => {
  assert.ok('Content-Security-Policy' in expectedHeaders({ mode: 'enforce' }));
  assert.equal(expectedHeaders({ mode: 'enforce' })['Content-Security-Policy'], expectedHeaders()['Content-Security-Policy-Report-Only']);
});
t('a complete header set passes (report-only and enforce)', () => {
  assert.deepEqual(auditHeaders(full(), 'x'), []);
  const m = full(); m.set('Content-Security-Policy', m.get('Content-Security-Policy-Report-Only')); m.delete('Content-Security-Policy-Report-Only');
  assert.deepEqual(auditHeaders(m, 'x'), []);
});
t('missing and wrong headers are reported', () => {
  const m = full(); m.delete('Strict-Transport-Security'); m.set('X-Frame-Options', 'SAMEORIGIN');
  const p = auditHeaders(m, 'x');
  assert.equal(p.length, 2); assert.match(p.join('\n'), /missing Strict-Transport-Security/); assert.match(p.join('\n'), /X-Frame-Options is "SAMEORIGIN"/);
});
t('weak HSTS and preload are reported', () => {
  const a = full(); a.set('Strict-Transport-Security', 'max-age=3600');
  assert.match(auditHeaders(a, 'x').join('\n'), /below one year/);
  const b = full(); b.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  assert.match(auditHeaders(b, 'x').join('\n'), /preload/);
});
t('CSP drift, unsafe-eval, external hosts and a double CSP are reported', () => {
  const a = full(); a.set('Content-Security-Policy-Report-Only', "default-src 'self'");
  assert.match(auditHeaders(a, 'x').join('\n'), /differs from scripts\/lib\/csp\.mjs/);
  const b = full(); b.set('Content-Security-Policy-Report-Only', expectedHeaders()['Content-Security-Policy-Report-Only'] + "; script-src 'unsafe-eval'");
  assert.match(auditHeaders(b, 'x').join('\n'), /unsafe-eval/);
  const c = full(); c.set('Content-Security-Policy-Report-Only', expectedHeaders()['Content-Security-Policy-Report-Only'] + '; img-src https:');
  assert.match(auditHeaders(c, 'x').join('\n'), /wildcard or external/);
  const d = full(); d.set('Content-Security-Policy', 'x');
  assert.match(auditHeaders(d, 'x').join('\n'), /both CSP/);
});
t('per-page script hashes are an accepted CSP form', () => {
  const m = full(); m.set('Content-Security-Policy-Report-Only', expectedHeaders()['Content-Security-Policy-Report-Only'].replace("'self' 'unsafe-inline'", "'self' 'sha256-AAAA='"));
  assert.deepEqual(auditHeaders(m, 'x'), []);
});
t('a built _headers without a /* CSP passes only when CSP is optional', () => {
  const m = full(); m.delete('Content-Security-Policy-Report-Only');
  assert.match(auditHeaders(m, 'x').join('\n'), /no Content-Security-Policy/);
  assert.deepEqual(auditHeaders(m, 'x', { requireCsp: false }), []);
});
t('_headers parser reads only the /* block', () => {
  const m = parseHeadersFile('# c\n/*\n  A: 1\n  B: two words\n\n/fonts/*\n  C: 3\n');
  assert.deepEqual([...m], [['A', '1'], ['B', 'two words']]);
});
t('nginx parser reads quoted and bare values and skips Cache-Control', () => {
  const m = parseNginxHeaders('add_header A "x y" always;\n  add_header B nosniff always;\nadd_header Cache-Control "z" always;\n');
  assert.deepEqual([...m], [['A', 'x y'], ['B', 'nosniff']]);
});
t('nginx: a location with its own add_header must include the snippet', () => {
  const bad = 'server {\n include /s/security-headers.conf;\n location / {\n add_header Cache-Control "x";\n }\n}';
  assert.match(nginxInheritanceProblems(bad, 'n').join('\n'), /location \/ sets add_header/);
  const ok = bad.replace('add_header Cache', 'include /s/security-headers.conf;\n add_header Cache');
  assert.deepEqual(nginxInheritanceProblems(ok, 'n'), []);
  assert.match(nginxInheritanceProblems('server {\n location / { try_files $uri =404; }\n}', 'n').join('\n'), /server block does not include/);
});
t('the repository configs are clean', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.deepEqual(auditHeaders(parseHeadersFile(read('deploy/cloudflare-pages/_headers')), '_headers'), []);
  assert.deepEqual(auditHeaders(parseNginxHeaders(read('deploy/nginx/persiana.conf') + '\n' + read('deploy/nginx/security-headers.conf')), 'nginx'), []);
  assert.deepEqual(nginxInheritanceProblems(read('deploy/nginx/persiana.conf'), 'nginx'), []);
});
console.log(`${n} header tests passed`);
