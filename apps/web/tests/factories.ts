/**
 * Test fixtures. Not a test file (name does not match `*.test.ts`), so Vitest
 * never runs it and v8 coverage ignores it (only `src/lib/**` is measured).
 * Everything here casts to the real types so the tests stay readable while the
 * schema keeps its many required-with-default fields.
 */
import type { MediaImage, Work } from '../src/lib/content/types';
import type { Empire, King } from '../src/lib/royal/types';

/** An owner-approved image. Override any field; `file_name` is required. */
export function image(o: Partial<MediaImage> & { file_name: string }): MediaImage {
  return {
    source_url: '',
    author: '',
    license: '',
    license_version: '',
    attribution_text: '',
    license_verified: false,
    width: 1000,
    height: 800,
    role: 'gallery',
    status: 'approved',
    notes: '',
    alt_fa: '',
    alt_en: '',
    ...o,
  } as MediaImage;
}

/** A work with a Persian body (for the period text) and optional media images/audio. */
export function work(o: {
  slug: string;
  order?: number;
  images?: MediaImage[];
  audio?: unknown[];
  meta?: Record<string, unknown>;
  periodFa?: string;
  coordinates?: [number, number] | null;
  coordinatesVerified?: boolean;
  /** fa body format: "mdx" is a releasable body, "md" is a received draft, false = no body. */
  fa?: 'mdx' | 'md' | false;
  en?: boolean;
}): Work {
  const faWanted = o.fa === 'mdx' || o.fa === 'md' || (o.fa !== false && o.periodFa !== undefined);
  const faFormat: 'mdx' | 'md' = o.fa === 'mdx' ? 'mdx' : 'md';
  const body = (locale: 'fa' | 'en', format: 'mdx' | 'md'): Work['bodies']['fa'] =>
    ({
      locale,
      file: format === 'mdx' ? `${locale}.mdx` : `${locale}.md`,
      format,
      frontmatter: { period: o.periodFa ?? '' },
      source: '',
    }) as unknown as Work['bodies']['fa'];

  return {
    slug: o.slug,
    order: o.order ?? 1,
    meta: {
      slug: o.slug,
      name_fa: o.slug,
      name_en: o.slug,
      category: 'cultural',
      status: 'draft',
      verified: false,
      confidence: 'low',
      ...(o.meta ?? {}),
    },
    media: { work_slug: o.slug, images: o.images ?? [], videos: [], ...(o.audio ? { audio: o.audio } : {}) },
    coordinates: o.coordinates ?? null,
    coordinatesVerified: o.coordinatesVerified ?? false,
    bodies: {
      fa: faWanted ? body('fa', faFormat) : null,
      en: o.en ? body('en', 'mdx') : null,
    },
  } as unknown as Work;
}

export function king(o: Partial<King['meta']> & { slug: string }): King {
  return {
    slug: o.slug,
    meta: {
      order: 1,
      name_fa: 'نام',
      name_en: 'Name',
      era_fa: '',
      era_en: '',
      summary_fa: 'خلاصه',
      status: 'published',
      verified: true,
      dynasty_fa: 'دودمان',
      dynasty_en: 'Dynasty',
      empire: 'achaemenid',
      reign_fa: '۵۵۹ تا ۵۳۰',
      reign_en: '559-530',
      ...o,
    },
    bodies: { fa: null, en: null },
  };
}

export function empire(o: Partial<Empire['meta']> & { slug: string }): Empire {
  return {
    slug: o.slug,
    meta: {
      order: 1,
      name_fa: 'نام',
      name_en: 'Name',
      era_fa: '',
      era_en: '',
      summary_fa: 'خلاصه',
      status: 'published',
      verified: true,
      type_fa: 'شاهنشاهی',
      type_en: 'Empire',
      span_fa: '۵۵۹ تا ۳۳۰ پیش از میلاد',
      span_en: '559-330 BCE',
      founder_fa: 'بنیان‌گذار',
      capital_fa: 'پایتخت',
      ...o,
    },
    bodies: { fa: null, en: null },
    kings: [],
  };
}
