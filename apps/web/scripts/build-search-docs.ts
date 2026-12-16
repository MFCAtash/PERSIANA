/**
 * Build-time half of the static search: normalizes (normalizeFa) every searchable field and writes
 * public/data/search.<locale>.json. The query side (packages/search) applies the same normalizeFa.
 *
 * Three content families feed the index: the ten heritage works, the kings and the
 * governments/empires of the royal archive. Royal records carry the English name, the dynasty,
 * the era/period and the reign/title as aliases so a query like «کوروش» or «ساسانی» or «Qajar»
 * resolves from either locale.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildDocs } from '@persiana/search';
import { LOCALES } from '@persiana/shared-utils';
import { loadAll } from '../src/lib/content/load';
import { loadRoyalArchive } from '../src/lib/royal/load-core';
import { buildRawDocs } from '../src/lib/search/raw-docs';

const { works, issues } = loadAll();
if (issues.some((i) => i.level === 'error')) { console.error('content has errors; run content:validate'); process.exit(1); }

const { kings, empires } = loadRoyalArchive();

const out = path.resolve(import.meta.dirname, '..', 'public', 'data');
fs.mkdirSync(out, { recursive: true });

for (const locale of LOCALES) {
  const raw = buildRawDocs(locale, works, kings, empires);
  fs.writeFileSync(path.join(out, `search.${locale}.json`), JSON.stringify({ version: 1, locale, docs: buildDocs(raw) }));
}
console.log(`search docs: ${works.length} works + ${kings.length} kings + ${empires.length} empires × ${LOCALES.length} locales`);
