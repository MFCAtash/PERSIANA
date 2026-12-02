import type { Locale } from '@persiana/shared-utils';
import type { Frontmatter, Media, MediaImage, MediaVideo, TimelineEvent, WorkMeta } from './schema';

export interface Body {
  locale: Locale;
  /** absolute file path (for error messages) */
  file: string;
  /** "mdx" for .mdx files (full MDX), "md" for received drafts (CommonMark + GFM only) */
  format: 'mdx' | 'md';
  frontmatter: Frontmatter;
  source: string;
}

export interface Work {
  slug: string;
  order: number;
  meta: WorkMeta;
  media: Media;
  /** [lng, lat] — approximate until content/heritage/_geo.yaml is verified */
  coordinates: [number, number] | null;
  coordinatesVerified: boolean;
  /** one body per locale; null = not written yet (the page shows a notice) */
  bodies: Record<Locale, Body | null>;
}

export interface ContentIssue {
  file: string;
  path: string;
  message: string;
  level: 'error' | 'warning';
}

export type { Frontmatter, Media, MediaImage, MediaVideo, TimelineEvent, WorkMeta };
