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
  it('health', async () => expect((await api().getHealth()).status).toBe('ok'));
  it('lists and filters heritage', async () => {
    const all = await api().listHeritage();
    expect(all.pagination.total).toBe(10);
    const nat = await api().listHeritage({ category: 'natural' });
    expect(nat.items.every((i) => i.category === 'natural')).toBe(true);
  });
  it('search normalizes Persian (ي/ی, diacritics, ZWNJ)', async () => {
    const r = await api().search({ q: 'تَخت', locale: 'fa' });
    expect(r[0]?.slug).toBe('persepolis');
  });
  it('map sites are GeoJSON points', async () => {
    const g = await api().getMapSites('en');
    expect(g.features[0]?.geometry.type).toBe('Point');
  });
  it('nearby sorts by distance', async () => {
    const r = await api().getNearbySites({ lng: 52.9, lat: 29.9, radiusKm: 100 });
    expect(r[0]?.slug).toBeDefined();
    expect(r.map((x) => x.distance_km)).toEqual([...r.map((x) => x.distance_km)].sort((a, b) => a - b));
  });
  it('maps 404 and 422 to ApiError', async () => {
    await expect(api().getHeritage('nope')).rejects.toMatchObject({ status: 404, code: 'not_found' });
    await expect(api().search({ q: '' })).rejects.toMatchObject({ status: 422 });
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
});
