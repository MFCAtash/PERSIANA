import { z } from 'zod';
import { SourceSchema } from './content/schema';

/**
 * Frontmatter of an architecture element description (content/architecture/<key>/<locale>.mdx).
 * Same policy as works and journal (ADR-0011): a description is SHOWN only when it is published AND verified
 * AND names at least one source. Until then the element page says "in preparation" and stays noindex.
 */
export const ElementFrontmatterSchema = z.object({
  key: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
  locale: z.enum(['fa', 'en']),
  status: z.enum(['draft', 'reviewed', 'published']),
  verified: z.boolean(),
  summary: z.string().optional(),
  sources: z.array(SourceSchema).default([]),
});
export type ElementFrontmatter = z.infer<typeof ElementFrontmatterSchema>;

export const isElementPublishable = (fm: ElementFrontmatter): boolean => fm.status === 'published' && fm.verified && fm.sources.length > 0;
