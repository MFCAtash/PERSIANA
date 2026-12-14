import { describe, expect, it } from 'vitest';
import { ApiError, type ApiClient } from '@persiana/api-client';
import { buildDocs } from '@persiana/search';
import { createDataSource, createStaticSource } from '@/lib/data/source';
import { createApiSource, createFallbackSource } from '@/lib/data/api-source';

const docs = buildDocs([{ slug: 'persepolis', kind: 'heritage', title: 'تخت جمشید', aliases: ['Persepolis'], category: 'cultural' }]);
const geo = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [52.89, 29.93] }, properties: { slug: 'persepolis' } }] };
const fetcher = async (url: string) => ({ ok: true, json: async () => (url.includes('search') ? { docs } : geo) });

describe('static source', () => {
  it('searches the prebuilt index (Persian-aware) and loads GeoJSON', async () => {
    const s = createStaticSource(fetcher);
    expect((await s.search('تَخت', 'fa'))[0]?.slug).toBe('persepolis');
    expect((await s.mapSites('fa')).features).toHaveLength(1);
    expect(s.lastUsed()).toBe('static');
  });
  it('fails clearly when the index is missing', async () => {
    const s = createStaticSource(async () => ({ ok: false, json: async () => ({}) }));
    await expect(s.search('x', 'fa')).rejects.toThrow('search index missing');
  });
});

const down = { search: async () => { throw new ApiError(0, 'network_error', 'down'); }, getMapSites: async () => { throw new ApiError(503, 'unavailable', 'down'); } } as unknown as ApiClient;
const bad = { search: async () => { throw new ApiError(422, 'validation_error', 'bad q'); } } as unknown as ApiClient;
const ok = { search: async () => [{ slug: 'persepolis', kind: 'heritage', title: 'تخت جمشید', score: 3 }] } as unknown as ApiClient;

describe('fallback source (degraded mode)', () => {
  it('uses the API when it works', async () => {
    const s = createFallbackSource(createApiSource(ok), createStaticSource(fetcher));
    expect((await s.search('تخت', 'fa'))[0]?.slug).toBe('persepolis');
    expect(s.lastUsed()).toBe('api');
  });
  it('falls back to static when the API is unreachable', async () => {
    const s = createFallbackSource(createApiSource(down), createStaticSource(fetcher));
    expect((await s.search('تخت', 'fa'))[0]?.slug).toBe('persepolis');
    expect((await s.mapSites('fa')).features).toHaveLength(1);
    expect(s.lastUsed()).toBe('static');
  });
  it('does not mask real 4xx answers', async () => {
    const s = createFallbackSource(createApiSource(bad), createStaticSource(fetcher));
    await expect(s.search('x', 'fa')).rejects.toMatchObject({ status: 422 });
  });
});

describe('factory', () => {
  it('defaults to static (NEXT_PUBLIC_USE_API=false)', () => {
    expect(createDataSource({ useApi: false, fetch: fetcher as unknown as typeof fetch }).kind).toBe('static');
    expect(createDataSource({ useApi: true, fetch: fetcher as unknown as typeof fetch }).kind).toBe('fallback');
  });
});

describe('degraded mode through the factory', () => {
  const base = 'http://localhost:8000';
  const combined = async (url: string) => {
    if (url.startsWith(base)) return { ok: false, status: 503, json: async () => ({ error: { code: 'down', message: 'down' } }) };
    return { ok: true, json: async () => (url.includes('search') ? { docs } : geo) };
  };

  it('loads the typed client lazily, tries the API first, then falls back to the static index', async () => {
    const s = createDataSource({ useApi: true, apiBaseUrl: base, fetch: combined as unknown as typeof fetch });
    expect(s.kind).toBe('fallback');
    expect((await s.search('تخت', 'fa'))[0]?.slug).toBe('persepolis');
    expect(s.lastUsed()).toBe('static');
    expect((await s.mapSites('fa')).features).toHaveLength(1);
    expect(s.lastUsed()).toBe('static');
  });
});

describe('static source guards', () => {
  it('rejects a missing geojson', async () => {
    const s = createStaticSource(async () => ({ ok: false, json: async () => ({}) }));
    await expect(s.mapSites('fa')).rejects.toThrow('geojson missing');
  });

  it('rejects a payload that is not a FeatureCollection', async () => {
    const s = createStaticSource(async () => ({ ok: true, json: async () => ({ type: 'Point' }) }));
    await expect(s.mapSites('fa')).rejects.toThrow('not a FeatureCollection');
  });
});
