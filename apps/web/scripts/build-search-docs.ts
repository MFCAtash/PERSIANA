/**
 * Build-time half of the static search: normalizes (normalizeFa) every searchable field and writes
 * public/data/search.<locale>.json. The query side (packages/search) applies the same normalizeFa.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildDocs, type RawDoc } from '@persiana/search';
import { LOCALES } from '@persiana/shared-utils';
import { loadAll } from '../src/lib/content/load';

const { works, issues } = loadAll();
if (issues.some((i) => i.level === 'error')) { console.error('content has errors; run content:validate'); process.exit(1); }
const out = path.resolve(import.meta.dirname, '..', 'public', 'data');
fs.mkdirSync(out, { recursive: true });
for (const locale of LOCALES) {
  const raw: RawDoc[] = works.map((w) => {
    const fm = w.bodies.fa?.frontmatter;
    return {
      slug: w.slug,
      kind: 'heritage',
      title: locale === 'fa' ? w.meta.name_fa : w.meta.name_en,
      // the other language's name is an alias, so Persian queries work on /en and Latin queries on /fa
      aliases: [locale === 'fa' ? w.meta.name_en : w.meta.name_fa, ...(fm?.other_names ?? [])],
      province: w.meta.province,
      period: fm?.period,
      summary: locale === 'fa' ? w.meta.card_summary_fa : undefined,
      category: w.meta.category,
    };
  });
  fs.writeFileSync(path.join(out, `search.${locale}.json`), JSON.stringify({ version: 1, locale, docs: buildDocs(raw) }));
}
console.log(`search docs: ${works.length} works × ${LOCALES.length} locales`);
