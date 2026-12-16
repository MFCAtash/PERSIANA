/**
 * The API-backed half of the data-source adapter (roadmap 3.5, Phase 8).
 *
 * Kept in a module of its own — and reached only through a dynamic `import()` in
 * `./source` — so the typed client and its zod schemas never enter the initial
 * browser bundle of the default static build (ADR-0001; see the performance budget).
 */
import { ApiError, createApiClient, type ApiClient, type HeritageDetail, type SearchResult } from '@persiana/api-client';
import type { Hit } from '@persiana/search';
import type { DataSource } from './source';

const toHit = (r: SearchResult): Hit => ({ slug: r.slug, kind: r.kind, title: r.title, snippet: r.snippet, score: r.score });

export function createApiSource(client: ApiClient): DataSource {
  let used: 'api' | null = null;
  return {
    kind: 'api',
    lastUsed: () => used,
    async search(q, locale, opts) { const r = (await client.search({ q, locale, limit: opts?.limit })).map(toHit); used = 'api'; return r; },
    async mapSites(locale) { const r = await client.getMapSites(locale); used = 'api'; return r; },
    async heritage(slug, locale): Promise<HeritageDetail> { const r = await client.getHeritage(slug, locale); used = 'api'; return r; },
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
  return {
    kind: 'fallback',
    lastUsed: () => used,
    search: (q, l, o) => run((s) => s.search(q, l, o)),
    mapSites: (l) => run((s) => s.mapSites(l)),
    heritage: (slug, l) => run((s) => s.heritage(slug, l)),
  };
}

export interface ApiSourceOptions { baseUrl: string; fetch?: typeof fetch; fallback: DataSource }

/** Builds the degraded-mode source: API client first, `fallback` (static) when the API is unreachable. */
export function createApiDataSource({ baseUrl, fetch, fallback }: ApiSourceOptions): DataSource {
  const client = createApiClient({ baseUrl, fetch, timeoutMs: 2500, retries: 0 });
  return createFallbackSource(createApiSource(client), fallback);
}
