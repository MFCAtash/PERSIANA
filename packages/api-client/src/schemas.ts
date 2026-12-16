/**
 * Runtime schemas for the responses the web app consumes (api/openapi.yaml, ADR-0001: search, map, nearby, health,
 * heritage). Every shape here is checked against the OpenAPI document by scripts/check-api-contract.py (fixtures) and by
 * tests/schemas.test.ts (same fixtures through Zod). If the API changes, change openapi.yaml first.
 */
import { z } from 'zod';

export const LocaleParam = z.enum(['fa', 'en']);
export type LocaleParam = z.infer<typeof LocaleParam>;
export const CategorySchema = z.enum(['cultural', 'natural', 'intangible', 'tentative']);
export const ConfidenceSchema = z.enum(['confirmed', 'probable', 'disputed', 'unverified']);

export const HealthSchema = z.object({ status: z.enum(['ok', 'degraded']), version: z.string().optional() });
export const ApiErrorBodySchema = z.object({ code: z.string(), message: z.string() });
export const LocalizedSchema = z.object({ fa: z.string(), en: z.string() });
export const TaxonSchema = z.object({ slug: z.string(), name: LocalizedSchema });
export const PointSchema = z.object({ lng: z.number(), lat: z.number() });

export const MediaSchema = z.object({
  type: z.enum(['image', 'video']),
  path: z.string(),
  alt: LocalizedSchema,
  caption: LocalizedSchema.optional(),
  author: z.string(),
  license: z.string(),
  license_url: z.string().url().optional(),
  source_url: z.string().url().optional(),
  attribution: z.string().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  blur: z.string().optional(),
});

export const SourceSchema = z.object({
  title: z.string(),
  author: z.string().optional(),
  year: z.number().int().optional(),
  url: z.string().url().optional(),
  tier: z.number().int().min(1).max(5),
  accessed_at: z.string().optional(),
});

export const HeritageSummarySchema = z.object({
  slug: z.string(),
  unesco_id: z.number().int(),
  name: LocalizedSchema,
  summary: LocalizedSchema.optional(),
  category: CategorySchema,
  unesco_year: z.number().int().optional(),
  serial: z.boolean().optional(),
  province: TaxonSchema.optional(),
  period: TaxonSchema.optional(),
  style: TaxonSchema.optional(),
  cover: MediaSchema.optional(),
  point: PointSchema.optional(),
  verified: z.boolean(),
  confidence: ConfidenceSchema,
});
export type HeritageSummary = z.infer<typeof HeritageSummarySchema>;

export const HeritageDetailSchema = HeritageSummarySchema.extend({
  criteria: z.array(z.string()).optional(),
  area_ha: z.number().nullable().optional(),
  buffer_ha: z.number().nullable().optional(),
  body: LocalizedSchema.optional(),
  media: z.array(MediaSchema).optional(),
  sources: z.array(SourceSchema).optional(),
  related: z.array(HeritageSummarySchema).optional(),
  verified_at: z.string().nullable().optional(),
});
export type HeritageDetail = z.infer<typeof HeritageDetailSchema>;

export const PaginationSchema = z.object({
  page: z.number().int(),
  page_size: z.number().int(),
  total: z.number().int(),
  total_pages: z.number().int().optional(),
  has_next: z.boolean().optional(),
  has_prev: z.boolean().optional(),
  next_page: z.number().int().nullable().optional(),
  prev_page: z.number().int().nullable().optional(),
  next_cursor: z.string().nullable().optional(),
  prev_cursor: z.string().nullable().optional(),
});
export const HeritagePageSchema = z.object({ items: z.array(HeritageSummarySchema), pagination: PaginationSchema });
export type HeritagePage = z.infer<typeof HeritagePageSchema>;

export const GeoJsonSchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(
    z.object({
      type: z.literal('Feature'),
      geometry: z.object({ type: z.literal('Point'), coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({ slug: z.string().optional(), name: z.string().optional(), category: CategorySchema.optional() }).passthrough(),
    }).passthrough(),
  ),
});
export type GeoJson = z.infer<typeof GeoJsonSchema>;

export const NearbySiteSchema = HeritageSummarySchema.extend({ distance_km: z.number() });
export const SearchResultSchema = z.object({
  slug: z.string(),
  kind: z.enum(['heritage', 'architecture', 'article']),
  title: z.string(),
  snippet: z.string().optional(),
  score: z.number(),
});
export type SearchResult = z.infer<typeof SearchResultSchema>;
