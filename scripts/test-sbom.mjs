import { buildSbom } from './sbom.mjs';
let failed = 0;
const ok = (n, c) => { console.log(`${c ? 'ok' : 'FAIL'} ${n}`); if (!c) failed++; };
const lock = { packages: {
  '': { name: 'persiana' },
  'node_modules/zod': { version: '3.23.8', integrity: 'sha512-AAAA', license: 'MIT', resolved: 'https://registry.npmjs.org/zod/-/zod-3.23.8.tgz' },
  'node_modules/@scope/pkg': { version: '1.0.0', dev: true },
  'apps/web/node_modules/@scope/pkg': { version: '1.0.0' },
  'node_modules/@persiana/ui': { resolved: 'packages/ui', link: true },
  'packages/ui': { name: '@persiana/ui', version: '0.2.0' },
} };
const s = buildSbom(lock, { version: '9.9.9', now: '2026-01-01T00:00:00Z' });
ok('CycloneDX 1.5 header', s.bomFormat === 'CycloneDX' && s.specVersion === '1.5');
ok('workspace links and the root are skipped', s.components.length === 2);
ok('scoped purl is encoded', s.components.some((c) => c.purl === 'pkg:npm/%40scope/pkg@1.0.0'));
ok('runtime use anywhere beats dev-only', s.components.find((c) => c.name === '@scope/pkg').scope === 'required');
ok('licence + hash + metadata version', s.components.find((c) => c.name === 'zod').licenses[0].license.id === 'MIT' && s.components.find((c) => c.name === 'zod').hashes[0].alg === 'SHA-512' && s.metadata.component.version === '9.9.9');
process.exit(failed ? 1 : 0);
