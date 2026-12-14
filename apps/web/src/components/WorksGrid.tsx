import type { ReactNode } from 'react';
import type { ListingItem } from '@/lib/listing';

/** One catalogue row: the pure, filterable data plus the already-rendered (server) card element. */
export interface WorkEntry { item: ListingItem; card: ReactNode }

/** The card grid, shared by the static catalogue and the island so both wrap the cards identically. */
export function WorksGrid({ children }: { children: ReactNode }) {
  return <div className="cards" data-works-grid style={{ marginBlockStart: 'var(--space-4)' }}>{children}</div>;
}
