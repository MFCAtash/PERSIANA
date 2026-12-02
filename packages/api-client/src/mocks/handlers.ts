import { http, HttpResponse } from 'msw';
import { normalizeFa } from '@persiana/shared-utils';
import list from '../../../../api/fixtures/heritage.list.json';
import mapFa from '../../../../api/fixtures/map.sites.fa.json';
import mapEn from '../../../../api/fixtures/map.sites.en.json';
import health from '../../../../api/fixtures/health.json';
import type { HeritageSummary } from '../schemas';

const items = list.items as unknown as HeritageSummary[];
const err = (status: number, code: string, message: string) => HttpResponse.json({ code, message }, { status });
const locale = (u: URL) => (u.searchParams.get('locale') === 'en' ? 'en' : 'fa');

function haversineKm(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** Handlers for the endpoints the web app uses. `base` = API origin (default http://localhost:8000). */
export function createHandlers(base = 'http://localhost:8000') {
  return [
    http.get(`${base}/health`, () => HttpResponse.json(health)),
    http.get(`${base}/health/ready`, () => HttpResponse.json(health)),
    http.get(`${base}/api/v1/heritage`, ({ request }) => {
      const u = new URL(request.url);
      const q = normalizeFa(u.searchParams.get('q') ?? '');
      const cat = u.searchParams.get('category');
      const page = Math.max(1, Number(u.searchParams.get('page') ?? 1));
      const size = Math.min(50, Math.max(1, Number(u.searchParams.get('page_size') ?? 12)));
      const filtered = items.filter((i) => (!cat || i.category === cat) && (!q || normalizeFa(`${i.name.fa} ${i.name.en}`).includes(q)));
      return HttpResponse.json({ items: filtered.slice((page - 1) * size, page * size), pagination: { page, page_size: size, total: filtered.length } });
    }),
    http.get(`${base}/api/v1/heritage/:slug`, ({ params }) => {
      const item = items.find((i) => i.slug === params.slug);
      return item ? HttpResponse.json(item) : err(404, 'not_found', 'Heritage site not found');
    }),
    http.get(`${base}/api/v1/map/sites`, ({ request }) => HttpResponse.json(locale(new URL(request.url)) === 'en' ? mapEn : mapFa, { headers: { 'content-type': 'application/geo+json' } })),
    http.get(`${base}/api/v1/map/nearby`, ({ request }) => {
      const u = new URL(request.url);
      const lng = Number(u.searchParams.get('lng')), lat = Number(u.searchParams.get('lat'));
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return err(422, 'validation_error', 'lng and lat are required numbers');
      const radius = Number(u.searchParams.get('radius_km') ?? 100), limit = Math.min(20, Number(u.searchParams.get('limit') ?? 5));
      const out = items.flatMap((i) => (i.point ? [{ ...i, distance_km: Math.round(haversineKm(lng, lat, i.point.lng, i.point.lat) * 10) / 10 }] : []))
        .filter((i) => i.distance_km <= radius).sort((a, b) => a.distance_km - b.distance_km).slice(0, limit);
      return HttpResponse.json(out);
    }),
    http.get(`${base}/api/v1/search`, ({ request }) => {
      const u = new URL(request.url);
      const raw = u.searchParams.get('q') ?? '';
      if (!raw.trim() || raw.length > 100) return err(422, 'validation_error', 'q must be 1..100 characters');
      const q = normalizeFa(raw);
      const loc = locale(u);
      const out = items.flatMap((i) => {
        const title = i.name[loc] || i.name.fa;
        const n = normalizeFa(title);
        const score = n === q ? 3 : n.startsWith(q) ? 2 : n.includes(q) ? 1 : 0;
        return score ? [{ slug: i.slug, kind: 'heritage' as const, title, score }] : [];
      }).sort((a, b) => b.score - a.score).slice(0, Number(u.searchParams.get('limit') ?? 10));
      return HttpResponse.json(out);
    }),
  ];
}

/** Everything answers 503: used to test the degraded mode (static fallback). */
export function createDownHandlers(base = 'http://localhost:8000') {
  return [http.all(`${base}/*`, () => err(503, 'unavailable', 'API is down (mock)'))];
}
