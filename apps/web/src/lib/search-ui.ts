/** UI-side helpers for the global search dialog. Pure. */
import type { Hit } from '@persiana/search';

/** Only heritage works have pages today; other kinds (architecture/article) get a link once their pages exist. */
export const hasPage = (h: Pick<Hit, 'kind'>): boolean => h.kind === 'heritage';
export const hitHref = (h: Pick<Hit, 'slug'>): string => `/works/${h.slug}`;
export const linkable = (hits: Hit[]): Hit[] => hits.filter(hasPage);

/** Next index when moving through `count` results with arrow keys; -1 means "back to the input". No wrap-around past the ends. */
export function moveIndex(current: number, dir: 1 | -1, count: number): number {
  if (count === 0) return -1;
  const next = current + dir;
  if (next < 0) return -1;
  return Math.min(next, count - 1);
}
