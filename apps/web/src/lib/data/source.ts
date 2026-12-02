/**
 * Data-source adapter (roadmap 3.5). The UI only talks to DataSource:
 *   static  — files in /data (default; NEXT_PUBLIC_USE_API=false)                       ADR-0001
 *   api     — typed client for the FastAPI backend (Phase 8)
 *   fallback— API first, static when the API is unreachable (degraded mode, tested)
 */
import { ApiError, createApiClient, type ApiClient, type GeoJson, GeoJsonSchema, type SearchResult } from '@persiana/api-client';
import { search as staticSearch, type Hit, type SearchDoc, type SearchOptions } from '@persiana/search';
import type { Locale } from '@persiana/shared-utils';

export interface DataSource {
  readonly kind: 'static' | 'api' | 'fallback';
  /** which backend answered the last call (for the "offline index" notice) */
  readonly lastUsed: () => 'static' | 'api' | null;
  search(q: string, locale: Locale, opts?: SearchOptions): Promise<Hit[]>;
  mapSites(locale: Locale): Promise<GeoJson>;
}

type Fetcher = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export function createStaticSource(fetcher: Fetcher = (u) => fetch(u)): DataSource {
  const cache = new Map<Locale, Promise<SearchDoc[]>>();
  const docs = (locale: Locale) => {
    if (!cache.has(locale)) {
      cache.set(locale, fetcher(`/data/search.${locale}.json`).then(async (r) => {
        if (!r.ok) throw new Error('search index missing');
        return ((await r.json()) as { docs: SearchDoc[] }).docs;
      }));
    }
    return cache.get(locale)!;
  };
  let used: 'static' | null = null;
  return {
    kind: 'static',
    lastUsed: () => used,
    async search(q, locale, opts) { const r = staticSearch(await docs(locale), q, opts); used = 'static'; return r; },
    async mapSites(locale) {
      const r = await fetcher(`/data/works.${locale}.geojson`);
      if (!r.ok) throw new Error('geojson missing');
      used = 'static';
      return GeoJsonSchema.parse(await r.json());
    },
  };
}

const toHit = (r: SearchResult): Hit => ({ slug: r.slug, kind: r.kind, title: r.title, snippet: r.snippet, score: r.score });

export function createApiSource(client: ApiClient): DataSource {
  let used: 'api' | null = null;
  return {
    kind: 'api',
    lastUsed: () => used,
    async search(q, locale, opts) { const r = (await client.search({ q, locale, limit: opts?.limit })).map(toHit); used = 'api'; return r; },
    async mapSites(locale) { const r = await client.getMapSites(locale); used = 'api'; return r; },
  };
}

/** API first; on network/5xx/timeout fall back to the static source. 4xx are real answers and are not masked. */
export function createFallbackSource(primary: DataSource, fallback: DataSource): DataSource {
  let used: 'static' | 'api' | null = null;
  const run = async <T,>(op: (s: DataSource) => Promise<T>): Promise<T> => {
    try {
      const r = await op(primary);
      used = primary.lastUsed();
      return r;
    } catch (e) {
      if (e instanceof ApiError && !e.unavailable) throw e;
      const r = await op(fallback);
      used = 'static';
      return r;
    }
  };
  return { kind: 'fallback', lastUsed: () => used, search: (q, l, o) => run((s) => s.search(q, l, o)), mapSites: (l) => run((s) => s.mapSites(l)) };
}

export interface DataSourceConfig { useApi?: boolean; apiBaseUrl?: string; fetch?: typeof fetch }

export function createDataSource(cfg: DataSourceConfig = {}): DataSource {
  const useApi = cfg.useApi ?? process.env.NEXT_PUBLIC_USE_API === 'true';
  const fetcher: Fetcher = (u) => (cfg.fetch ?? fetch)(u);
  const staticSrc = createStaticSource(fetcher);
  if (!useApi) return staticSrc;
  const base = cfg.apiBaseUrl ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';
  return createFallbackSource(createApiSource(createApiClient({ baseUrl: base, fetch: cfg.fetch, timeoutMs: 2500, retries: 0 })), staticSrc);
}
