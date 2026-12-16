/**
 * Single source of truth for content validation in the web app (Zod).
 * Mirrors content-schema/frontmatter.schema.json and is cross-checked by content-schema/fixtures
 * (apps/web/tests/schema.fixtures.test.ts + scripts/validate-content.py --fixtures).
 *
 * Policy (ADR-0011):  DRAFT-TOLERANT, PUBLISH-STRICT.
 *   status "draft" | "reviewed" -> only the identity fields are required (so work-in-progress texts build);
 *   status "published"         -> the full schema + verified: true + at least one source.
 */
import { z } from 'zod';

export const LocaleSchema = z.enum(['fa', 'en']);
export const CategorySchema = z.enum(['cultural', 'natural', 'intangible', 'tentative']);
export const StatusSchema = z.enum(['draft', 'reviewed', 'published']);
export const ConfidenceSchema = z.enum(['confirmed', 'probable', 'disputed', 'unverified']);
const slug = z.string().regex(/^[a-z0-9-]+$/, 'slug: lowercase latin letters, digits, hyphen');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const SourceSchema = z.object({
  title: z.string().min(1),
  author: z.string().optional(),
  year: z.number().int().optional(),
  url: z.string().url().optional(),
  tier: z.number().int().min(1).max(5),
  accessed_at: isoDate.optional(),
});

/** [lng, lat] within Iran's bounding range (same limits as the JSON schema) */
export const CoordinatesSchema = z.tuple([z.number().min(43).max(64), z.number().min(24).max(40)]);

const baseFrontmatter = z
  .object({
    slug,
    slug_fa: slug.optional(),
    slug_en: slug.optional(),
    locale: LocaleSchema,
    unesco_id: z.number().int().min(1).optional(),
    name_fa: z.string().min(1),
    name_en: z.string().min(1),
    other_names: z.array(z.string()).optional(),
    order_in_atlas: z.number().int().min(1).optional(),
    chapter: z.string().optional(),
    category: CategorySchema,
    unesco_year: z.number().int().min(1978).optional(),
    criteria: z.array(z.string().regex(/^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/)).optional(),
    serial: z.boolean().optional(),
    components: z.array(z.string()).optional(),
    province: z.string().optional(),
    nearest_city: z.string().optional(),
    coordinates: CoordinatesSchema.optional(),
    period: z.string().optional(),
    civilization: z.string().optional(),
    area_ha: z.number().min(0).nullable().optional(),
    buffer_ha: z.number().min(0).nullable().optional(),
    voice: z.string().optional(),
    status: StatusSchema,
    sources: z.array(SourceSchema).optional(),
    verified: z.boolean(),
    confidence: ConfidenceSchema,
    verified_at: isoDate.nullable().optional(),
    verified_by: z.string().nullable().optional(),
  })
  .passthrough();

const REQUIRED_WHEN_PUBLISHED = [
  'unesco_id', 'unesco_year', 'serial', 'province', 'coordinates', 'period', 'voice', 'sources',
] as const;

export const FrontmatterSchema = baseFrontmatter.superRefine((fm, ctx) => {
  if (fm.status !== 'published') return;
  for (const key of REQUIRED_WHEN_PUBLISHED) {
    if ((fm as Record<string, unknown>)[key] === undefined) {
      ctx.addIssue({ code: 'custom', path: [key], message: `required when status is "published"` });
    }
  }
  if (fm.verified !== true) {
    ctx.addIssue({ code: 'custom', path: ['verified'], message: 'published content must have verified: true' });
  }
  if (!fm.sources || fm.sources.length < 1) {
    ctx.addIssue({ code: 'custom', path: ['sources'], message: 'published content needs at least one source' });
  }
});
export type Frontmatter = z.infer<typeof FrontmatterSchema>;

/**
 * One dated event of a work's timeline (meta.yaml `timeline:`). Shown on the page ONLY when `verified: true` and a `source` is given
 * (see lib/timeline.ts): a date that nobody has checked is never displayed.
 */
export const TimelineEventSchema = z.object({
  id: slug,
  label_fa: z.string().min(1),
  label_en: z.string().min(1).optional(),
  title_fa: z.string().min(1),
  title_en: z.string().min(1).optional(),
  text_fa: z.string().optional(),
  text_en: z.string().optional(),
  source: z.string().default(''),
  verified: z.boolean().default(false),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

/** content/heritage/<slug>/meta.yaml (structured data derived from the received text) */
export const WorkMetaSchema = z
  .object({
    slug,
    intake_order: z.number().int().optional(),
    pilot: z.boolean().optional(),
    audience: z.string().optional(),
    name_fa: z.string().min(1),
    name_en: z.string().min(1),
    category: CategorySchema,
    unesco_year: z.number().int().min(1978).optional(),
    province: z.string().optional(),
    serial: z.boolean().optional(),
    /** Owner-supplied period / civilization text (from `_pilot.yaml` unless filled in meta.yaml). */
    period: z.string().optional(),
    civilization: z.string().optional(),
    status: StatusSchema,
    verified: z.boolean(),
    confidence: ConfidenceSchema,
    card_summary_fa: z.string().optional(),
    highlights_fa: z.array(z.string()).default([]),
    identity_table_fa: z.array(z.object({ key: z.string(), value: z.string() })).default([]),
    sections_fa: z.array(z.string()).default([]),
    body_file: z.string().optional(),
    media_file: z.string().optional(),
    facts_file: z.string().optional(),
    todo: z.array(z.string()).optional(),
    timeline: z.array(TimelineEventSchema).default([]),
  })
  .passthrough();
export type WorkMeta = z.infer<typeof WorkMetaSchema>;

/** content/heritage/<slug>/media.yaml */
export const ImageSchema = z
  .object({
    file_name: z.string().min(1),
    source_url: z.string().default(''),
    author: z.string().default(''),
    license: z.string().default(''),
    license_version: z.string().default(''),
    attribution_text: z.string().default(''),
    license_verified: z.boolean().default(false),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    role: z.string().min(1),
    sha256: z.string().optional(),
    status: z.enum(['approved', 'needs-review', 'rejected']),
    notes: z.string().default(''),
    alt_fa: z.string().default(''),
    alt_en: z.string().default(''),
  })
  .passthrough();
/** A self-hosted video (content/heritage/<slug>/videos/<file_name>). No third-party embeds (ADR-0001). */
export const VideoSchema = z
  .object({
    file_name: z.string().regex(/\.(mp4|webm)$/i, 'file_name: .mp4 or .webm'),
    poster_file: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    title_fa: z.string().default(''),
    title_en: z.string().default(''),
    author: z.string().default(''),
    license: z.string().default(''),
    attribution_text: z.string().default(''),
    license_verified: z.boolean().default(false),
    captions_fa: z.string().optional(),
    captions_en: z.string().optional(),
    status: z.enum(['approved', 'needs-review', 'rejected']),
  })
  .passthrough();
export type MediaVideo = z.infer<typeof VideoSchema>;

export const MediaSchema = z
  .object({
    work_slug: slug,
    required_minimum: z.number().int().optional(),
    images: z.array(ImageSchema).default([]),
    videos: z.array(VideoSchema).default([]),
  })
  .passthrough();
export type MediaImage = z.infer<typeof ImageSchema>;
export type Media = z.infer<typeof MediaSchema>;

/** content/heritage/_pilot.yaml */
export const PilotSchema = z
  .object({
    works: z.array(z.object({ order: z.number().int(), slug, name_fa: z.string(), name_en: z.string() }).passthrough()).min(1),
  })
  .passthrough();

/** content/heritage/_geo.yaml (approximate until verified) */
export const GeoSchema = z.object({
  version: z.number().int(),
  verified: z.boolean(),
  works: z.record(z.string(), CoordinatesSchema),
});
