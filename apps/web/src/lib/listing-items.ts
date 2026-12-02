import { periodKeys, provinceKeys } from './taxonomy';
import { workName, type Work } from './content';
import type { Locale } from '@persiana/shared-utils';
import type { ListingItem } from './listing';

const ANCIENT = new Set(['elamite', 'median', 'achaemenid', 'parthian', 'sasanian']);
const eraKeys = (periods: string[]): string[] => [...new Set(periods.map((p) => (ANCIENT.has(p) ? 'ancient' : 'islamic')))];

/** Work → filterable row. Period comes from the Persian frontmatter text (the only place it exists today). */
export function listingItem(w: Work, locale: Locale): ListingItem {
  return {
    slug: w.slug,
    order: w.order,
    name: workName(w, locale),
    category: w.meta.category,
    type: w.meta.serial ? 'serial' : 'single',
    provinces: provinceKeys(w.meta.province),
    periods: periodKeys(w.bodies.fa?.frontmatter.period),
    year: w.meta.unesco_year ?? null,
    eras: eraKeys(periodKeys(w.bodies.fa?.frontmatter.period)),
    unesco: w.meta.unesco_year != null,
    ...(w.coordinates ? { lng: w.coordinates[0], lat: w.coordinates[1] } : {}),
  };
}
