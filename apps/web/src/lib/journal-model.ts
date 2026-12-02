import { z } from 'zod';
import { SourceSchema } from './content/schema';

/**
 * Journal article frontmatter (content/journal/<slug>/<locale>.mdx).
 * Same policy as works (ADR-0011): a draft may be incomplete; an article is LISTED only when it is
 * published AND verified AND names at least one source — an unsourced article never reaches the site.
 */
export const JournalFrontmatterSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  locale: z.enum(['fa', 'en']),
  title: z.string().min(1),
  summary: z.string().optional(),
  status: z.enum(['draft', 'reviewed', 'published']),
  verified: z.boolean(),
  published_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  related_works: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).default([]),
});
export type JournalFrontmatter = z.infer<typeof JournalFrontmatterSchema>;

export const isListable = (fm: JournalFrontmatter): boolean => fm.status === 'published' && fm.verified && fm.sources.length > 0;

/** Newest first; undated articles last; ties by slug (stable output between builds). */
export function sortArticles<T extends { published_at?: string | undefined; slug: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? '') || a.slug.localeCompare(b.slug));
}
