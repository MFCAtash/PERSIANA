import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { ApiError, createApiClient } from '../src';
import { createDownHandlers } from '../src/mocks';
import { createMockServer } from '../src/mocks/server';

const BASE = 'http://localhost:8000';
const server = createMockServer(BASE);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
const api = () => createApiClient({ baseUrl: BASE, retries: 1, timeoutMs: 1000 });

describe('api client against the MSW mock', () => {
  it('health and readiness', async () => {
    expect((await api().getHealth()).status).toBe('ok');
    expect((await api().getReady()).status).toBe('ok');
  });
  it('uses the default timeout and retry options', async () => {
    const client = createApiClient({ baseUrl: BASE });
    expect((await client.getHealth()).status).toBe('ok');
  });
  it('lists and filters heritage', async () => {
    const all = await api().listHeritage();
    expect(all.pagination.total).toBe(10);
    const nat = await api().listHeritage({ category: 'natural' });
    expect(nat.items.every((i) => i.category === 'natural')).toBe(true);
    const query = await api().listHeritage({ q: 'تخت', page: 1, pageSize: 1, sort: 'name' });
    expect(query.pagination.total).toBe(2);
    expect(query.items).toHaveLength(1);
  });
  it('loads one heritage detail', async () => {
    const detail = await api().getHeritage('persepolis');
    expect(detail.slug).toBe('persepolis');
    expect((await api().getHeritage('persepolis', 'en')).name.en).toBe('Persepolis');
  });
  it('search normalizes Persian (ي/ی, diacritics, ZWNJ)', async () => {
    const r = await api().search({ q: 'تَخت', locale: 'fa' });
    expect(r[0]?.slug).toBe('persepolis');
  });
  it('search ranks exact, prefix and substring matches in both locales', async () => {
    const exact = await api().search({ q: 'تخت جمشید', locale: 'fa' });
    expect(exact[0]).toMatchObject({ slug: 'persepolis', score: 3 });
    const sub = await api().search({ q: 'جمشید' });
    expect(sub.some((r) => r.slug === 'persepolis' && r.score === 1)).toBe(true);
    const en = await api().search({ q: 'pers', locale: 'en' });
    expect(en[0]).toMatchObject({ slug: 'persepolis', score: 2 });
    expect(en.some((r) => r.slug === 'persian-garden' && r.score === 1)).toBe(true);
  });
  it('map sites are GeoJSON points', async () => {
    const g = await api().getMapSites('en');
    expect(g.features[0]?.geometry.type).toBe('Point');
    const fa = await api().getMapSites();
    expect(fa.features).toHaveLength(10);
  });
  it('nearby sorts by distance and applies default radius/limit', async () => {
    const r = await api().getNearbySites({ lng: 52.9, lat: 29.9, radiusKm: 100 });
    expect(r[0]?.slug).toBeDefined();
    expect(r.map((x) => x.distance_km)).toEqual([...r.map((x) => x.distance_km)].sort((a, b) => a - b));
    const defaults = await api().getNearbySites({ lng: 52.9, lat: 29.9 });
    expect(defaults.length).toBeLessThanOrEqual(5);
  });
  it('maps 404 and 422 to ApiError', async () => {
    await expect(api().getHeritage('nope')).rejects.toMatchObject({ status: 404, code: 'not_found' });
    await expect(api().search({ q: '' })).rejects.toMatchObject({ status: 422 });
    await expect(api().getNearbySites({ lng: Number.NaN, lat: Number.NaN })).rejects.toMatchObject({ status: 422, code: 'validation_error' });
  });
  it('rejects responses that break the contract', async () => {
    server.use(http.get(`${BASE}/health`, () => HttpResponse.json({ status: 'maybe' })));
    await expect(api().getHealth()).rejects.toMatchObject({ code: 'invalid_response' });
  });
  it('retries once on 5xx', async () => {
    let calls = 0;
    server.use(http.get(`${BASE}/health`, () => (++calls === 1 ? HttpResponse.json({ code: 'x', message: 'x' }, { status: 503 }) : HttpResponse.json({ status: 'ok' }))));
    expect((await api().getHealth()).status).toBe('ok');
    expect(calls).toBe(2);
  });
  it('flags unavailability when the API is down', async () => {
    server.use(...createDownHandlers(BASE));
    const e = await api().getHealth().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).unavailable).toBe(true);
  });
  it('falls back to a generic HTTP error when the error body is not JSON', async () => {
    server.use(http.get(`${BASE}/health`, () => new HttpResponse('oops', { status: 500 })));
    const client = createApiClient({ baseUrl: BASE, retries: 0 });
    await expect(client.getHealth()).rejects.toMatchObject({ status: 500, code: 'http_error', message: 'HTTP 500' });
  });
  it('reports network failures and timeouts as unavailable', async () => {
    const network = createApiClient({ baseUrl: BASE, retries: 0, fetch: (() => Promise.reject(new TypeError('fetch failed'))) as unknown as typeof fetch });
    await expect(network.getHealth()).rejects.toMatchObject({ status: 0, code: 'network_error' });

    const hanging = ((_url: string | URL | Request, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })) as unknown as typeof fetch;
    const timeout = createApiClient({ baseUrl: BASE, retries: 0, timeoutMs: 5, fetch: hanging });
    const err = await timeout.getHealth().catch((x: unknown) => x);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, code: 'timeout' });
    expect((err as ApiError).unavailable).toBe(true);
  });
});
