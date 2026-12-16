// node scripts/test-deploy-assets.mjs — unit tests for scripts/lib/deploy-assets.mjs (no dependencies)
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOINDEX_RULE, prepareDeploy, securityTxt, servedSecurityTxt, withNoindex } from './lib/deploy-assets.mjs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const template = readFileSync(join(root, 'deploy/well-known/security.txt'), 'utf8');

const built = (withHeaders = false) => {
  const d = mkdtempSync(join(tmpdir(), 'persiana-deploy-'));
  writeFileSync(join(d, 'index.html'), '<html></html>');
  if (withHeaders) writeFileSync(join(d, '_headers'), '/*\n  Content-Security-Policy: default-src \'self\'\n');
  return d;
};

t('securityTxt fills Contact and Canonical and leaves the rest alone', () => {
  const out = securityTxt(template, { contact: 'security@persiana.example', siteUrl: 'https://persiana.example/' });
  assert.match(out, /^Contact: mailto:security@persiana\.example$/m);
  assert.match(out, /^Canonical: https:\/\/persiana\.example\/\.well-known\/security\.txt$/m);
  assert.match(out, /^Expires: /m); // untouched
});
t('securityTxt accepts a mailto: value without doubling the scheme', () => {
  assert.match(securityTxt(template, { contact: 'mailto:a@b.example' }), /^Contact: mailto:a@b\.example$/m);
});
t('securityTxt with no options is the template unchanged', () => assert.equal(securityTxt(template), template));
t('servedSecurityTxt drops the instructional comments but keeps the fields', () => {
  const out = servedSecurityTxt(template, { contact: 'a@b.example', siteUrl: 'https://x.example' });
  assert.doesNotMatch(out, /^\s*#/m);
  assert.doesNotMatch(out, /Copy it into the exported site/);
  assert.match(out, /^Contact: mailto:a@b\.example$/m);
  assert.match(out, /^Preferred-Languages: fa, en$/m);
});
t('withNoindex appends once and is idempotent', () => {
  const once = withNoindex('# h\n/*\n  A: 1\n');
  assert.ok(once.includes(NOINDEX_RULE));
  assert.equal(withNoindex(once), once);
  assert.equal(once.match(/X-Robots-Tag/g).length, 1);
});
t('prepareDeploy refuses a directory that is not a built site', () => {
  const d = mkdtempSync(join(tmpdir(), 'persiana-empty-'));
  try { assert.throws(() => prepareDeploy({ root, outDir: d }), /not a built site/); } finally { rmSync(d, { recursive: true, force: true }); }
});
t('prepareDeploy copies redirects, the header template and security.txt', () => {
  const d = built();
  try {
    const { copied } = prepareDeploy({ root, outDir: d });
    assert.deepEqual(copied, ['_redirects', '_headers', '.well-known/security.txt']);
    assert.match(readFileSync(join(d, '_redirects'), 'utf8'), /^\/\s+\/fa\/\s+302/m);
    assert.match(readFileSync(join(d, '_headers'), 'utf8'), /Content-Security-Policy:/);
    assert.ok(existsSync(join(d, '.well-known/security.txt')));
  } finally { rmSync(d, { recursive: true, force: true }); }
});
t('prepareDeploy keeps a _headers the build already wrote (production CSP)', () => {
  const d = built(true);
  try {
    prepareDeploy({ root, outDir: d, noindex: false });
    const h = readFileSync(join(d, '_headers'), 'utf8');
    assert.match(h, /default-src 'self'/);
    assert.doesNotMatch(h, /X-Robots-Tag/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
t('prepareDeploy --noindex adds X-Robots-Tag and stays idempotent', () => {
  const d = built();
  try {
    prepareDeploy({ root, outDir: d, noindex: true });
    prepareDeploy({ root, outDir: d, noindex: true });
    const h = readFileSync(join(d, '_headers'), 'utf8');
    assert.equal(h.match(/X-Robots-Tag/g).length, 1);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
t('prepareDeploy substitutes the production contact and site url', () => {
  const d = built();
  try {
    prepareDeploy({ root, outDir: d, contact: 'security@persiana.example', siteUrl: 'https://persiana.example' });
    const txt = readFileSync(join(d, '.well-known/security.txt'), 'utf8');
    assert.match(txt, /^Contact: mailto:security@persiana\.example$/m);
    assert.doesNotMatch(txt, /example\.org/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
t('all three deploy workflows assemble assets through this script', () => {
  for (const wf of ['deploy-preview', 'deploy-staging', 'deploy-production']) {
    const src = readFileSync(join(root, '.github/workflows', `${wf}.yml`), 'utf8');
    assert.match(src, /node scripts\/deploy-assets\.mjs/, `${wf} does not call deploy-assets.mjs`);
    const noindex = /node scripts\/deploy-assets\.mjs --noindex/.test(src);
    assert.equal(noindex, wf === 'deploy-production' ? false : true, `${wf} noindex flag is wrong`);
  }
});
t('the served security.txt the export gets is RFC 9116 valid', () => {
  const d = built();
  try {
    prepareDeploy({ root, outDir: d });
    const txt = readFileSync(join(d, '.well-known/security.txt'), 'utf8');
    assert.doesNotMatch(txt, /^\s*#/m);
    assert.match(txt, /^Contact: (mailto:|https:)/m);
    assert.ok(Date.parse(txt.match(/^Expires: (.+)$/m)[1]) > Date.now() + 30 * 24 * 3600 * 1000);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

console.log(`${n} deploy-asset checks passed`);
