#!/usr/bin/env node
// Roadmap 7.3 — front-end SBOM (CycloneDX 1.5 JSON) generated from package-lock.json (offline; commit the lock first).
//   npm run sbom                 -> docs/release/sbom.cdx.json
//   node scripts/sbom.mjs --lock=path/to/package-lock.json --out=path
// Includes every installed package (name, version, purl, integrity hash, licence when the lock records one, dev flag).
// It does NOT scan for vulnerabilities (npm audit / Trivy do) and does not replace a licence review.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];

const purl = (name, version) => `pkg:npm/${name.startsWith('@') ? name.replace('@', '%40') : name}@${version}`;

export function buildSbom(lock, { version = '0.0.0', now = new Date().toISOString() } = {}) {
  const entries = Object.entries(lock.packages ?? {}).filter(([k, v]) => k.includes('node_modules/') && v && !v.link && v.version);
  const seen = new Map();
  for (const [key, v] of entries) {
    const name = v.name ?? key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length);
    const id = `${name}@${v.version}`;
    const prev = seen.get(id);
    // a package that is a runtime dependency anywhere is not "dev-only"
    if (prev) { prev.dev = prev.dev && Boolean(v.dev); continue; }
    seen.set(id, { name, version: v.version, integrity: v.integrity, license: v.license, dev: Boolean(v.dev), resolved: v.resolved });
  }
  const components = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version)).map((c) => {
    const comp = { type: 'library', 'bom-ref': purl(c.name, c.version), name: c.name, version: c.version, purl: purl(c.name, c.version), scope: c.dev ? 'optional' : 'required' };
    if (c.license) comp.licenses = [{ license: { id: String(c.license) } }];
    const m = /^(sha\d+)-(.+)$/.exec(c.integrity ?? '');
    if (m) comp.hashes = [{ alg: m[1].toUpperCase().replace('SHA', 'SHA-'), content: Buffer.from(m[2], 'base64').toString('hex') }];
    if (c.resolved) comp.externalReferences = [{ type: 'distribution', url: c.resolved }];
    return comp;
  });
  return {
    bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
    metadata: { timestamp: now, component: { type: 'application', name: 'persiana', version }, tools: { components: [{ type: 'application', name: 'persiana scripts/sbom.mjs' }] } },
    components,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lockPath = resolve(root, arg('lock') ?? 'package-lock.json');
  const out = resolve(root, arg('out') ?? 'docs/release/sbom.cdx.json');
  if (!existsSync(lockPath)) { console.error('package-lock.json not found — run `npm install` and commit the lock file first'); process.exit(2); }
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const sbom = buildSbom(JSON.parse(readFileSync(lockPath, 'utf8')), { version: pkg.version });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(sbom, null, 2) + '\n');
  const noLicense = sbom.components.filter((c) => !c.licenses).length;
  console.log(`sbom: ${sbom.components.length} components -> ${out.replace(root + '/', '')} (${noLicense} without licence info in the lock; review those by hand)`);
}
