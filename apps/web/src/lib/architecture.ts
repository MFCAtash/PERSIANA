/**
 * Architecture page data (roadmap 5.5).
 * Periods are DERIVED from the works' own period text (taxonomy.ts) — no new historical claims are made here.
 * Elements are names only here; the sourced, owner-verified description lives in content/architecture/<key>/<locale>.mdx (architecture-content.ts) and is shown only when published + verified + sourced.
 */
export interface ArchElement { key: string; fa: string; en: string }
export const ARCH_ELEMENTS: ArchElement[] = [
  { key: 'iwan', fa: 'ایوان', en: 'Iwan' },
  { key: 'dome', fa: 'گنبد', en: 'Dome' },
  { key: 'muqarnas', fa: 'مقرنس', en: 'Muqarnas' },
  { key: 'column', fa: 'ستون', en: 'Column' },
  { key: 'chahar-bagh', fa: 'چهارباغ', en: 'Chahar Bagh' },
];

export const getElement = (key: string): ArchElement | undefined => ARCH_ELEMENTS.find((e) => e.key === key);

/**
 * Works whose own Persian text mentions the element's name (stem match, like the period facets in taxonomy.ts).
 * This is a DERIVED cross-reference, not a claim: it says "the text of this work uses this word", nothing about what the element is.
 */
export function worksMentioning<T extends { slug: string }>(element: ArchElement, works: { work: T; text: string }[]): T[] {
  const re = new RegExp(`(^|[^\\u0600-\\u06FF])${element.fa}`);
  return works.filter((w) => re.test(w.text)).map((w) => w.work);
}
