/**
 * Turns the loaded content into the raw documents the static search index is built from.
 *
 * One implementation, two callers: `scripts/build-search-docs.ts` (writes public/data/search.<locale>.json)
 * and the search evaluation (`tests/search-eval.test.ts`), so the corpus measured is exactly the corpus shipped.
 */
import type { RawDoc } from '@persiana/search';
import type { Locale } from '@persiana/shared-utils';
import type { Work } from '../content/types';
import type { Empire, King } from '../royal/types';

export function buildRawDocs(locale: Locale, works: Work[], kings: King[], empires: Empire[]): RawDoc[] {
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

  return [...heritage, ...royalKings, ...royalEmpires];
}