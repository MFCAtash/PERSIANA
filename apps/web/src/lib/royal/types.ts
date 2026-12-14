/** Types for the royal-archive sections (kings and governments/empires). */
import type { Locale } from '@persiana/shared-utils';
import type { ResponsiveSources } from '../media';

export interface RoyalImage {
  src: string;
  alt_fa: string;
  credit_fa?: string;
  width?: number;
  height?: number;
  /** AVIF/WebP/JPEG srcsets from the build pipeline; absent until `sync` has run (falls back to `src`). */
  responsive?: ResponsiveSources;
}

export interface RoyalFact {
  key: string;
  value: string;
}

export interface RoyalEvent {
  year: string;
  title: string;
  body?: string;
}

export interface RoyalSource {
  label: string;
  url?: string;
}

interface RoyalBase {
  slug: string;
  order: number;
  name_fa: string;
  name_en: string;
  era_fa: string;
  era_en: string;
  summary_fa: string;
  summary_en?: string;
  status: 'draft' | 'published';
  verified: boolean;
  /** Letter(s) for the designed fallback tile shown when no cover image exists. */
  monogram?: string;
  cover?: RoyalImage;
  gallery?: RoyalImage[];
  facts?: RoyalFact[];
  timeline?: RoyalEvent[];
  sources?: RoyalSource[];
}

export interface KingMeta extends RoyalBase {
  dynasty_fa: string;
  dynasty_en: string;
  /** slug of the government/empire this king belongs to */
  empire: string;
  reign_fa: string;
  reign_en: string;
  title_fa?: string;
  title_en?: string;
}

export interface EmpireMeta extends RoyalBase {
  type_fa: string;
  type_en: string;
  span_fa: string;
  span_en: string;
  founder_fa: string;
  founder_en?: string;
  capital_fa: string;
  capital_en?: string;
}

export interface RoyalBody {
  locale: Locale;
  file: string;
  format: 'md' | 'mdx';
  source: string;
}

export interface King {
  slug: string;
  meta: KingMeta;
  /** one body per locale; null = not written yet (the page shows a notice) */
  bodies: Record<Locale, RoyalBody | null>;
}

export interface Empire {
  slug: string;
  meta: EmpireMeta;
  /** one body per locale; null = not written yet (the page shows a notice) */
  bodies: Record<Locale, RoyalBody | null>;
  /** slugs of the kings filed under this government */
  kings: string[];
}
