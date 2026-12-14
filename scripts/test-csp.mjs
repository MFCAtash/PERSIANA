// node scripts/test-csp.mjs — unit tests for scripts/lib/csp.mjs (no dependencies)
import assert from 'node:assert/strict';
import { hashOf, headersLimits, inlineScripts, inlineStyles, policy } from './lib/csp.mjs';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const html = '<html><script src="/a.js"></script><script>self.x=1</script><script type="application/ld+json">{"a":1}</script><script id="e"> </script><style>a{}</style></html>';
t('finds only executable inline scripts', () => assert.deepEqual(inlineScripts(html), ['self.x=1']));
t('finds inline styles', () => assert.deepEqual(inlineStyles(html), ['a{}']));
t('hash is sha256-base64 in quotes', () => assert.match(hashOf('self.x=1'), /^'sha256-[A-Za-z0-9+/]{43}='$/));
t('hash is stable', () => assert.equal(hashOf('a'), hashOf('a')));
t('default policy is enforced and has no external hosts', () => {
  const p = policy();
  assert.equal(p.header, 'Content-Security-Policy');
  assert.doesNotMatch(p.value, /https?:/);
  assert.match(p.value, /frame-ancestors 'none'/);
  assert.match(p.value, /object-src 'none'/);
  assert.match(p.value, /frame-src 'none'/);
  assert.match(p.value, /script-src-attr 'none'/);
});
t('report-only mode keeps the observation header', () => assert.equal(policy({ mode: 'report-only' }).header, 'Content-Security-Policy-Report-Only'));
t('hashes replace unsafe-inline for scripts', () => {
  const v = policy({ scriptHashes: ["'sha256-x='"] }).value;
  assert.match(v, /script-src 'self' 'sha256-x='/);
  assert.doesNotMatch(v, /script-src[^;]*unsafe-inline/);
});
t('host limits are reported', () => {
  assert.deepEqual(headersLimits(['x']), []);
  assert.equal(headersLimits(Array(101).fill('x')).length, 1);
  assert.equal(headersLimits(['x'.repeat(2001)]).length, 1);
});
console.log(`${n} passed`);
