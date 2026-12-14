/**
 * Pure builders for the side-by-side comparison view (`/compare`). It reads only
 * fields already stored in the archive and fixes one set of rows per kind, so the
 * two columns always line up. No React and no filesystem, so it is unit-tested
 * (tests/royal-compare.test.ts). It never invents a relation or a date.
 */
import type { Locale } from '@persiana/shared-utils';
import type { Empire, King, RoyalFact, RoyalImage } from './types';

export type CompareKind = 'kings' | 'empires';

export interface CompareItem {
  id: string;
  name: string;
  /** reign (a king) or span (a government) */
  subtitle: string;
  href: string;
  image?: RoyalImage;
  monogram: string;
  summary: string;
  /** stable, label-aligned facts — the comparison table rows come from these */
  facts: RoyalFact[];
}

export interface CompareData {
  kings: CompareItem[];
  empires: CompareItem[];
}

export interface CompareRow {
  key: string;
  a: string;
  b: string;
  /** true when the two values differ (the view marks these rows) */
  differ: boolean;
}

export const COMPARE_KINDS: readonly CompareKind[] = ['kings', 'empires'];

const glyph = (monogram: string | undefined, name: string): string => monogram?.trim() || [...name.trim()][0] || '—';

/** Builds the pickable items for both kinds, in the archive's own order. */
export function buildCompare(kings: King[], empires: Empire[], locale: Locale): CompareData {
  const fa = locale === 'fa';
  const government = new Map(empires.map((e) => [e.slug, fa ? e.meta.name_fa : e.meta.name_en]));

  const kingItems: CompareItem[] = kings.map((k) => {
    const name = fa ? k.meta.name_fa : k.meta.name_en;
    const facts: RoyalFact[] = [
      { key: fa ? 'دودمان' : 'Dynasty', value: fa ? k.meta.dynasty_fa : k.meta.dynasty_en },
      { key: fa ? 'دورهٔ حکومت' : 'Reign', value: fa ? k.meta.reign_fa : k.meta.reign_en },
    ];
    const gov = government.get(k.meta.empire);
    if (gov) facts.push({ key: fa ? 'حکومت' : 'Government', value: gov });
    const title = fa ? k.meta.title_fa : k.meta.title_en;
    if (title) facts.push({ key: fa ? 'عنوان' : 'Title', value: title });
    facts.push({ key: fa ? 'دورهٔ تاریخی' : 'Era', value: fa ? k.meta.era_fa : k.meta.era_en });
    return {
      id: k.slug,
      name,
      subtitle: fa ? k.meta.reign_fa : k.meta.reign_en,
      href: `/kings/${k.slug}`,
      image: k.meta.cover,
      monogram: glyph(k.meta.monogram, name),
      summary: fa ? k.meta.summary_fa : k.meta.summary_en ?? k.meta.summary_fa,
      facts,
    };
  });

  const empireItems: CompareItem[] = empires.map((e) => {
    const name = fa ? e.meta.name_fa : e.meta.name_en;
    const facts: RoyalFact[] = [
      { key: fa ? 'گونه' : 'Type', value: fa ? e.meta.type_fa : e.meta.type_en },
      { key: fa ? 'دوره' : 'Period', value: fa ? e.meta.span_fa : e.meta.span_en },
      { key: fa ? 'بنیان‌گذار' : 'Founder', value: fa ? e.meta.founder_fa : e.meta.founder_en ?? e.meta.founder_fa },
      { key: fa ? 'پایتخت(ها)' : 'Capital(s)', value: fa ? e.meta.capital_fa : e.meta.capital_en ?? e.meta.capital_fa },
      { key: fa ? 'دورهٔ تاریخی' : 'Era', value: fa ? e.meta.era_fa : e.meta.era_en },
    ];
    return {
      id: e.slug,
      name,
      subtitle: fa ? e.meta.span_fa : e.meta.span_en,
      href: `/empires/${e.slug}`,
      image: e.meta.cover,
      monogram: glyph(e.meta.monogram, name),
      summary: fa ? e.meta.summary_fa : e.meta.summary_en ?? e.meta.summary_fa,
      facts,
    };
  });

  return { kings: kingItems, empires: empireItems };
}

/** The union of both items' fact labels, in first-seen order, with each value. */
export function compareRows(a: CompareItem | undefined, b: CompareItem | undefined): CompareRow[] {
  if (!a || !b) return [];
  const keys: string[] = [];
  for (const fact of [...a.facts, ...b.facts]) if (!keys.includes(fact.key)) keys.push(fact.key);
  const value = (item: CompareItem, key: string): string => item.facts.find((f) => f.key === key)?.value ?? '';
  return keys.map((key) => {
    const av = value(a, key);
    const bv = value(b, key);
    return { key, a: av, b: bv, differ: av !== bv };
  });
}
