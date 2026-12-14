/**
 * Pure ordering for the royal archive browser (`/kings`, `/empires`). The browser
 * passes a name comparator so the same rule works for Persian and English
 * (Intl.Collator on the client). `startYear` is the numeric key already parsed
 * from the owner's Persian date text (astronomical years, BCE negative; null when
 * the text has no digits), so sorting never invents a date. No React and no
 * filesystem, so it is unit-tested (tests/royal-sort.test.ts).
 */

export type RoyalSort = 'archive' | 'chronology' | 'recent' | 'name';

export interface SortableEntry {
  name: string;
  /** start of the reign/span in astronomical years (BCE negative), or null when unknown */
  startYear: number | null;
}

export const ROYAL_SORTS: readonly RoyalSort[] = ['archive', 'chronology', 'recent', 'name'];

/**
 * Returns a new array. `archive` keeps the order the archive was built in;
 * `chronology` orders oldest-first and `recent` newest-first, both with unknown
 * dates last; `name` uses the supplied comparator. The input array is never mutated.
 */
export function sortRoyal<T extends SortableEntry>(items: readonly T[], sort: RoyalSort, compareNames: (a: string, b: string) => number): T[] {
  const list = items.slice();
  // oldest-first, but an unknown (null) date always sorts last
  const olderFirst = (a: T, b: T): number => {
    if (a.startYear === null && b.startYear === null) return 0;
    if (a.startYear === null) return 1;
    if (b.startYear === null) return -1;
    return a.startYear - b.startYear;
  };
  if (sort === 'name') list.sort((a, b) => compareNames(a.name, b.name));
  else if (sort === 'chronology') list.sort(olderFirst);
  // newest-first for the dated records, keeping undated ones at the end
  else if (sort === 'recent') list.sort((a, b) => (a.startYear === null || b.startYear === null ? olderFirst(a, b) : -olderFirst(a, b)));
  return list;
}
