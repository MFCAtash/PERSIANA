import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type { Manifest, ManifestEntry } from './media';

const load = cache((slug: string): Manifest => {
  const file = path.join(process.cwd(), 'public', 'media', slug, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error(`image manifest missing for "${slug}" — run: npm run sync -w @persiana/web`);
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Manifest;
});

export function getManifestEntry(slug: string, fileName: string): ManifestEntry {
  const e = load(slug)[fileName];
  if (!e) throw new Error(`image "${fileName}" of "${slug}" is not in the manifest (status must be approved) — run sync`);
  return e;
}
