import { z, ZodError } from 'zod';
import {
  type GeoJson, GeoJsonSchema, HealthSchema, HeritageDetailSchema, HeritagePageSchema, type HeritageDetail, type HeritagePage,
  LocaleParam, NearbySiteSchema, SearchResultSchema, type SearchResult, ApiErrorBodySchema,
} from './schemas';

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string, public override readonly cause?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
  /** true when the failure is a network/5xx/timeout problem (the static fallback should take over) */
  get unavailable(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  /** per attempt, default 4000 ms */
  timeoutMs?: number;
  /** extra attempts for GET on network error / 5xx, default 1 */
  retries?: number;
}

type Query = Record<string, string | number | boolean | undefined>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createApiClient(opts: ApiClientOptions) {
  const base = opts.baseUrl.replace(/\/+$/, '');
  const doFetch = opts.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const timeoutMs = opts.timeoutMs ?? 4000;
  const retries = opts.retries ?? 1;

  async function request<S extends z.ZodType>(schema: S, path: string, query?: Query): Promise<z.infer<S>> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) qs.set(k, String(v));
    const url = `${base}${path}${qs.size ? `?${qs}` : ''}`;
    let last: ApiError | undefined;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), timeoutMs);
      try {
        const res = await doFetch(url, { method: 'GET', headers: { accept: 'application/json, application/geo+json' }, signal: ctl.signal });
        if (!res.ok) {
          const body = ApiErrorBodySchema.safeParse(await res.json().catch(() => null));
          throw new ApiError(res.status, body.success ? body.data.code : 'http_error', body.success ? body.data.message : `HTTP ${res.status}`);
        }
        return schema.parse(await res.json()) as z.infer<S>;
      } catch (e) {
        if (e instanceof ApiError) last = e;
        else if (e instanceof ZodError) throw new ApiError(502, 'invalid_response', 'Response does not match the contract', e);
        else last = new ApiError(0, ctl.signal.aborted ? 'timeout' : 'network_error', 'API unreachable', e);
        if (!last.unavailable || attempt === retries) throw last;
        await sleep(150 * (attempt + 1));
      } finally {
        clearTimeout(timer);
      }
    }
    throw last ?? new ApiError(0, 'unknown', 'unknown error');
  }

  return {
    /** @operationId getHealth */
    getHealth: () => request(HealthSchema, '/health'),
    /** @operationId getReady */
    getReady: () => request(HealthSchema, '/health/ready'),
    /** @operationId listHeritage */
    listHeritage: (p: { locale?: LocaleParam; category?: string; province?: string; period?: string; style?: string; q?: string; sort?: 'name' | 'year' | 'relevance'; page?: number; pageSize?: number; cursor?: string } = {}): Promise<HeritagePage> =>
      request(HeritagePageSchema, '/api/v1/heritage', { locale: p.locale, category: p.category, province: p.province, period: p.period, style: p.style, q: p.q, sort: p.sort, page: p.page, page_size: p.pageSize, cursor: p.cursor }),
    /** @operationId getHeritage */
    getHeritage: (slug: string, locale: LocaleParam = 'fa'): Promise<HeritageDetail> =>
      request(HeritageDetailSchema, `/api/v1/heritage/${encodeURIComponent(slug)}`, { locale }),
    /** @operationId getMapSites */
    getMapSites: (locale: LocaleParam = 'fa'): Promise<GeoJson> => request(GeoJsonSchema, '/api/v1/map/sites', { locale }),
    /** @operationId getNearbySites */
    getNearbySites: (p: { lng: number; lat: number; radiusKm?: number; limit?: number; locale?: LocaleParam }) =>
      request(z.array(NearbySiteSchema), '/api/v1/map/nearby', { lng: p.lng, lat: p.lat, radius_km: p.radiusKm, limit: p.limit, locale: p.locale }),
    /** @operationId search */
    search: (p: { q: string; locale?: LocaleParam; limit?: number }): Promise<SearchResult[]> =>
      request(z.array(SearchResultSchema), '/api/v1/search', { q: p.q, locale: p.locale, limit: p.limit }),
  };
}
export type ApiClient = ReturnType<typeof createApiClient>;
