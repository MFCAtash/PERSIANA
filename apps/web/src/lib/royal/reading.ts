/**
 * Table of contents for a royal record (`/kings/[slug]`, `/empires/[slug]`).
 * The body's level-2 headings carry the same `sec-N` ids the renderer emits
 * (`lib/toc.ts`), and the timeline section that the page appends to the article is
 * added last so the contents column matches the visible reading order. No React and
 * no filesystem, so it is unit-tested (`tests/royal-reading.test.ts`).
 */
import { extractToc, type Heading } from '@/lib/toc';
import type { RoyalBody } from './types';

/** id of the timeline section heading the king/empire pages render inside the article */
export const TIMELINE_SECTION_ID = 'royal-tl-h';

/**
 * Returns the contents entries for a record. A locale without a body yields only the
 * timeline entry (or nothing), so the layout can fall back to the wide article column.
 */
export function royalToc(body: RoyalBody | null, timelineHeading?: string | null): Heading[] {
  const headings = body ? extractToc(body.source) : [];
  return timelineHeading ? [...headings, { id: TIMELINE_SECTION_ID, label: timelineHeading }] : headings;
}
