/**
 * Data-source adapter (roadmap 3.5). The UI only talks to DataSource:
 *   static  — files in /data (default; NEXT_PUBLIC_USE_API=false)                       ADR-0001
 *   api     — typed client for the FastAPI backend (Phase 8); built in ./api-source
 *   fallback— API first, static when the API is unreachable (degraded mode, tested)
 *
 * Only the static source lives in this module. The API client (and its zod schemas) is
 * reached with a dynamic `import()` the first time an API call is made, so the default
 * static build ships no schema/validator code to the browser (performance budget).
 */
import { search as staticSearch, type Hit, type SearchDoc, type SearchOptions } from '@persiana/search';
import type { GeoJson, HeritageDetail } from '@persiana/api-client';
import type { Locale } from '@persiana/shared-utils';

export interface DataSource {
  readonly kind: 'static' | 'api' | 'fallback';
  /** which backend answered the last call (for the "offline index" notice) */
  readonly lastUsed: () => 'static' | 'api' | null;
  search(q: string, locale: Locale, opts?: SearchOptions): Promise<Hit[]>;
  mapSites(locale: Locale): Promise<GeoJson>;
  /**
   * The canonical record for one work, or null when this source has no online record (the static
   * source always returns null: its page content already came from the repository files).
   */
  heritage(slug: string, locale: Locale): Promise<HeritageDetail | null>;
}

type Fetcher = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

/** Structural guard for the build-generated GeoJSON: no schema library in the browser bundle. */
function asGeoJson(value: unknown): GeoJson {
  const v = value as { type?: unknown; features?: unknown } | null;
  if (!v || v.type !== 'FeatureCollection' || !Array.isArray(v.features)) throw new Error('geojson is not a FeatureCollection');
  return value as GeoJson;
}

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
      return asGeoJson(await r.json());
    },
    async heritage() { used = 'static'; return null; },
  };
}

export interface DataSourceConfig { useApi?: boolean; apiBaseUrl?: string; fetch?: typeof fetch }

export function createDataSource(cfg: DataSourceConfig = {}): DataSource {
  const useApi = cfg.useApi ?? process.env.NEXT_PUBLIC_USE_API === 'true';
  const fetcher: Fetcher = (u) => (cfg.fetch ?? fetch)(u);
  const staticSrc = createStaticSource(fetcher);
  if (!useApi) return staticSrc;
  const base = cfg.apiBaseUrl ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';
  // Load the typed client only when the API backend is enabled (Phase 8), off the static bundle.
  let pending: Promise<DataSource> | null = null;
  const api = () => (pending ??= import('./api-source').then((m) => m.createApiDataSource({ baseUrl: base, fetch: cfg.fetch, fallback: staticSrc })));
  let used: 'static' | 'api' | null = null;
  const run = async <T,>(op: (s: DataSource) => Promise<T>): Promise<T> => {
    const real = await api();
    const r = await op(real);
    used = real.lastUsed();
    return r;
  };
  return {
    kind: 'fallback',
    lastUsed: () => used,
    search: (q, l, o) => run((s) => s.search(q, l, o)),
    mapSites: (l) => run((s) => s.mapSites(l)),
    heritage: (slug, l) => run((s) => s.heritage(slug, l)),
  };
}
