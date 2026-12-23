import type { Locale } from '@persiana/shared-utils';
import type { Empire, King, RoyalFact, RoyalImage } from './types';

export * from './load';
export * from './reading';
export type * from './types';

export const kingName = (k: King, locale: Locale): string => (locale === 'fa' ? k.meta.name_fa : k.meta.name_en);
export const kingTitle = (k: King, locale: Locale): string | undefined => (locale === 'fa' ? k.meta.title_fa : k.meta.title_en);
export const kingReign = (k: King, locale: Locale): string => (locale === 'fa' ? k.meta.reign_fa : k.meta.reign_en);
export const kingDynasty = (k: King, locale: Locale): string => (locale === 'fa' ? k.meta.dynasty_fa : k.meta.dynasty_en);
export const kingSummary = (k: King, locale: Locale): string => (locale === 'fa' ? k.meta.summary_fa : k.meta.summary_en ?? k.meta.summary_fa);

export const empireName = (e: Empire, locale: Locale): string => (locale === 'fa' ? e.meta.name_fa : e.meta.name_en);
export const empireType = (e: Empire, locale: Locale): string => (locale === 'fa' ? e.meta.type_fa : e.meta.type_en);
export const empireSpan = (e: Empire, locale: Locale): string => (locale === 'fa' ? e.meta.span_fa : e.meta.span_en);
export const empireSummary = (e: Empire, locale: Locale): string => (locale === 'fa' ? e.meta.summary_fa : e.meta.summary_en ?? e.meta.summary_fa);

/** Basic identity facts for a king page (only well-established fields, no invented dates). */
export function kingFacts(k: King, locale: Locale): RoyalFact[] {
  const facts: RoyalFact[] = [
    { key: locale === 'fa' ? 'دودمان' : 'Dynasty', value: kingDynasty(k, locale) },
    { key: locale === 'fa' ? 'دورهٔ حکومت' : 'Reign', value: kingReign(k, locale) },
  ];
  const title = kingTitle(k, locale);
  if (title) facts.push({ key: locale === 'fa' ? 'عنوان' : 'Title', value: title });
  // Extra fact rows come from the Persian source text; never mix them into the English page.
  if (locale === 'fa' && k.meta.facts?.length) facts.push(...k.meta.facts);
  return facts;
}

export function empireFacts(e: Empire, locale: Locale): RoyalFact[] {
  const fa = locale === 'fa';
  const facts: RoyalFact[] = [
    { key: fa ? 'گونه' : 'Type', value: empireType(e, locale) },
    { key: fa ? 'دوره' : 'Period', value: empireSpan(e, locale) },
    { key: fa ? 'بنیان‌گذار' : 'Founder', value: fa ? e.meta.founder_fa : e.meta.founder_en ?? e.meta.founder_fa },
    { key: fa ? 'پایتخت(ها)' : 'Capital(s)', value: fa ? e.meta.capital_fa : e.meta.capital_en ?? e.meta.capital_fa },
  ];
  if (locale === 'fa' && e.meta.facts?.length) facts.push(...e.meta.facts);
  return facts;
}

export const coverOf = (meta: { cover?: RoyalImage }): RoyalImage | undefined => meta.cover;
export const galleryOf = (meta: { gallery?: RoyalImage[] }): RoyalImage[] => (meta.gallery ?? []).filter((i) => i.src);
/** Letter(s) for the designed monogram fallback, when no cover image is set. */
export const monogramOf = (meta: { monogram?: string }, name: string): string => meta.monogram?.trim() || ([...name.trim()][0] ?? '—');

export const royalPath = (kind: 'kings' | 'empires', slug: string): string => `/${kind}/${slug}`;

/**
 * «سه‌گانهٔ فرمانروا» — the featured ruler(s) whose portraits fill each government
 * cover: the Achaemenids show a shared triptych (Cyrus, Darius, Xerxes) and every
 * other government shows its defining ruler. Slugs point at archive king records.
 */
export const EMPIRE_RULERS: Record<string, string[]> = {
  achaemenid: ['cyrus-the-great', 'darius-the-great', 'xerxes-i'],
  safavid: ['shah-abbas-i'],
  qajar: ['naser-al-din-shah'],
  parthian: ['mithridates-ii'],
  sasanian: ['khosrow-i'],
  saffarid: ['yaqub-ibn-layth'],
  seljuk: ['malik-shah-i'],
  afsharid: ['nader-shah'],
  pahlavi: ['reza-shah'],
};

export interface EmpireRuler {
  slug: string;
  name: string;
  image?: RoyalImage;
  monogram: string;
}

/** Resolves the featured ruler(s) of a government from the archive's king records. */
export function empireRulers(empire: Empire, kings: readonly King[], locale: Locale): EmpireRuler[] {
  const slugs = EMPIRE_RULERS[empire.slug] ?? [];
  return slugs.flatMap((slug) => {
    const king = kings.find((k) => k.slug === slug);
    if (!king) return [];
    const name = kingName(king, locale);
    return [{ slug, name, image: coverOf(king.meta), monogram: monogramOf(king.meta, name) }];
  });
}
