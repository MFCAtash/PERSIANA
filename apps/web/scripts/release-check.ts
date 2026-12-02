/**
 * Release gate (stricter than the build): every work published + verified, every shown image has a verified licence.
 * Not part of `build` — run it before turning NEXT_PUBLIC_ALLOW_INDEXING on:  npm run content:release
 */
import { loadAll } from '../src/lib/content/load';

const { works } = loadAll();
const problems: string[] = [];
for (const w of works) {
  if (w.meta.status !== 'published' || !w.meta.verified) problems.push(`${w.slug}: status=${w.meta.status}, verified=${w.meta.verified}`);
  if (!w.bodies.fa) problems.push(`${w.slug}: no fa body`);
  if (!w.coordinatesVerified) problems.push(`${w.slug}: coordinates are approximate`);
  const bad = w.media.images.filter((i) => i.status === 'approved' && !i.license_verified);
  if (bad.length) problems.push(`${w.slug}: ${bad.length} approved image(s) without verified licence`);
}
for (const p of problems) console.error('  ✘ ' + p);
console.log(problems.length ? `RELEASE GATE FAIL (${problems.length})` : 'RELEASE GATE PASS');
process.exit(problems.length ? 1 : 0);
