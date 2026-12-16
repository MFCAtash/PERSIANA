/**
 * Pure helpers for the interactive «گاه‌شمار» (unified timeline). The timeline stores
 * every date as signed astronomical years (BCE negative) parsed from the owner's own text;
 * nothing here invents a date. Unit-tested in `tests/royal-timeline.test.ts`.
 */

export interface TimelineSpanLike {
  start: number;
  end: number;
}

export interface TimelineEmpireLike {
  slug: string;
  era: string;
  kings: { era: string }[];
}

/** Governments ordered by their actual start year (earliest first), independent of archive order. */
export function chronologicalSpans<T extends TimelineSpanLike>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.start - b.start || a.end - b.end);
}

/**
 * Proportional weights for the compact overview ribbon: one segment per government,
 * sized by the number of years it spans (never zero, so a one-year span still shows).
 */
export function ribbonSegments<T extends TimelineSpanLike>(items: readonly T[]): { item: T; years: number }[] {
  return chronologicalSpans(items)
    .filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end))
    .map((item) => ({ item, years: Math.max(1, Math.abs(item.end - item.start)) }));
}

/**
 * Applies the two facet filters. `era` decides which actors are visible; `empire`
 * isolates one government. An empire is kept when the era matches either the empire
 * itself or at least one of its kings, and its king list is narrowed to the era.
 */
export function filterTimeline<T extends TimelineEmpireLike>(
  empires: readonly T[],
  era: string,
  empire: string,
): { empire: T; kings: T['kings'] }[] {
  return empires
    .filter((e) => empire === 'all' || e.slug === empire)
    .filter((e) => era === 'all' || e.era === era || e.kings.some((k) => k.era === era))
    .map((e) => ({
      empire: e,
      kings: era === 'all' ? e.kings : e.kings.filter((k) => k.era === era),
    }));
}
