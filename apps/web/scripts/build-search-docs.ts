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
import { buildDocs, type RawDoc } from '@persiana/search';
import { LOCALES } from '@persiana/shared-utils';
import { loadAll } from '../src/lib/content/load';
import { loadRoyalArchive } from '../src/lib/royal/load-core';

const { works, issues } = loadAll();
if (issues.some((i) => i.level === 'error')) { console.error('content has errors; run content:validate'); process.exit(1); }

const { kings, empires } = loadRoyalArchive();

const out = path.resolve(import.meta.dirname, '..', 'public', 'data');
fs.mkdirSync(out, { recursive: true });

for (const locale of LOCALES) {
  const fa = locale === 'fa';
  const heritage: RawDoc[] = works.map((w) => {
    const fm = w.bodies.fa?.frontmatter;
    return {
      slug: w.slug,
      kind: 'heritage',
      title: fa ? w.meta.name_fa : w.meta.name_en,
      // the other language's name is an alias, so Persian queries work on /en and Latin queries on /fa
      aliases: [fa ? w.meta.name_en : w.meta.name_fa, ...(fm?.other_names ?? [])],
      province: w.meta.province,
      period: fm?.period,
      summary: fa ? w.meta.card_summary_fa : undefined,
      category: w.meta.category,
    };
  });

  const royalKings: RawDoc[] = kings.map((k) => ({
    slug: k.slug,
    kind: 'king',
    title: fa ? k.meta.name_fa : k.meta.name_en,
    aliases: [
      fa ? k.meta.name_en : k.meta.name_fa,
      k.meta.dynasty_fa,
      k.meta.dynasty_en,
      k.meta.title_fa ?? '',
      k.meta.title_en ?? '',
      k.meta.reign_fa,
      k.meta.reign_en,
      k.meta.era_fa,
    ].filter(Boolean),
    period: fa ? k.meta.era_fa : k.meta.era_en,
    summary: fa ? k.meta.summary_fa : k.meta.summary_en ?? k.meta.summary_fa,
    category: k.meta.empire,
  }));

  const royalEmpires: RawDoc[] = empires.map((e) => ({
    slug: e.slug,
    kind: 'empire',
    title: fa ? e.meta.name_fa : e.meta.name_en,
    aliases: [
      fa ? e.meta.name_en : e.meta.name_fa,
      e.meta.type_fa,
      e.meta.type_en,
      e.meta.founder_fa,
      e.meta.founder_en ?? '',
      e.meta.span_fa,
      e.meta.span_en,
      e.meta.capital_fa,
      e.meta.era_fa,
    ].filter(Boolean),
    period: fa ? e.meta.era_fa : e.meta.era_en,
    summary: fa ? e.meta.summary_fa : e.meta.summary_en ?? e.meta.summary_fa,
    category: e.slug,
  }));

  const raw: RawDoc[] = [...heritage, ...royalKings, ...royalEmpires];
  fs.writeFileSync(path.join(out, `search.${locale}.json`), JSON.stringify({ version: 1, locale, docs: buildDocs(raw) }));
}
console.log(`search docs: ${works.length} works + ${kings.length} kings + ${empires.length} empires × ${LOCALES.length} locales`);
