/** "Related works" (roadmap phase 6): deterministic score from the same derived taxonomy the filters use. Pure. */
import type { ListingItem } from './listing';

export const RELATED_LIMIT = 3;

export function relatedScore(a: ListingItem, b: ListingItem): number {
  const shared = (x: string[], y: string[]) => x.filter((v) => y.includes(v)).length;
  return shared(a.provinces, b.provinces) * 3 + shared(a.periods, b.periods) * 2 + (a.category === b.category ? 1 : 0) + (a.type === b.type ? 0.5 : 0);
}

/** Best matches first; ties keep content order; never the work itself; a work with no overlap at all is not "related". */
export function relatedTo(slug: string, all: ListingItem[], limit = RELATED_LIMIT): ListingItem[] {
  const me = all.find((w) => w.slug === slug);
  if (!me) return [];
  const sharesSomething = (w: ListingItem) => w.provinces.some((p) => me.provinces.includes(p)) || w.periods.some((p) => me.periods.includes(p)) || w.category === me.category;
  return all
    .filter((w) => w.slug !== slug && sharesSomething(w))
    .map((w) => ({ w, s: relatedScore(me, w) }))
    .sort((x, y) => y.s - x.s || x.w.order - y.w.order)
    .slice(0, limit)
    .map((x) => x.w);
}
