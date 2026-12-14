// node scripts/test-security-txt.mjs — checks deploy/well-known/security.txt against RFC 9116 (no dependencies).
// RFC 9116 requires `Contact` and `Expires`; a served security.txt must not be expired, and the
// canonical URL must be https. The file is a template with placeholder values (owner item), so this
// checks structure and freshness, not that the address is real.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

const raw = readFileSync(new URL('../deploy/well-known/security.txt', import.meta.url), 'utf8');
const fields = new Map();
for (const line of raw.split(/\r?\n/)) {
  if (/^\s*#/.test(line) || line.trim() === '') continue;
  const m = line.match(/^([A-Za-z-]+):\s*(.+?)\s*$/);
  assert.ok(m, `unparseable line: ${line}`);
  fields.set(m[1], m[2]);
}

t('has the two RFC 9116 required fields (Contact, Expires)', () => {
  assert.ok(fields.has('Contact'), 'missing Contact');
  assert.ok(fields.has('Expires'), 'missing Expires');
});
t('Contact is a mailto: or https: URI', () => assert.match(fields.get('Contact'), /^(mailto:|https:)/));
t('Expires is a valid ISO date at least 30 days out', () => {
  const exp = Date.parse(fields.get('Expires'));
  assert.ok(Number.isFinite(exp), 'Expires is not a date');
  assert.ok(exp > Date.now() + 30 * 24 * 3600 * 1000, 'Expires is not at least 30 days in the future');
});
t('Canonical is an https URL ending in /.well-known/security.txt', () => {
  const c = fields.get('Canonical');
  assert.match(c, /^https:\/\//);
  assert.match(c, /\/\.well-known\/security\.txt$/);
});
t('Preferred-Languages lists fa before en (Persian-first)', () => {
  const langs = fields.get('Preferred-Languages').split(',').map((s) => s.trim());
  assert.equal(langs[0], 'fa');
});

console.log(`${n} security.txt checks passed`);
