import { describe, expect, it } from 'vitest';
import type { GeoJson } from '@persiana/api-client';
import { pinsFromGeo } from '@/lib/pins-from-geo';

const serverPins = [
  { slug: 'persepolis', name: 'تخت جمشید', lng: 52.89, lat: 29.93, province: 'فارس' },
  { slug: 'pasargadae', name: 'پاسارگاد', lng: 53.17, lat: 30.2, province: 'فارس' },
];

const geo = (features: GeoJson['features']): GeoJson => ({ type: 'FeatureCollection', features });
const point = (slug: string | undefined, name: string | undefined, coords: [number, number] = [52.9, 29.9]) => ({
  type: 'Feature' as const,
  geometry: { type: 'Point' as const, coordinates: coords },
  properties: { ...(slug ? { slug } : {}), ...(name ? { name } : {}) },
});

describe('pinsFromGeo', () => {
  it('maps live features and keeps the server province label', () => {
    const pins = pinsFromGeo(geo([point('persepolis', 'Persepolis')]), serverPins);
    expect(pins).toEqual([{ slug: 'persepolis', name: 'Persepolis', lng: 52.9, lat: 29.9, province: 'فارس' }]);
  });

  it('keeps the server name when the API omits one', () => {
    expect(pinsFromGeo(geo([point('pasargadae', undefined)]), serverPins)?.[0]?.name).toBe('پاسارگاد');
  });

  it('adds works that are not in the static server list', () => {
    const pins = pinsFromGeo(geo([point('new-work', 'New work', [48.0, 36.0])]), serverPins);
    expect(pins).toEqual([{ slug: 'new-work', name: 'New work', lng: 48, lat: 36 }]);
  });

  it('drops missing slugs, duplicates and unusable coordinates', () => {
    const pins = pinsFromGeo(geo([
      point(undefined, 'no slug'),
      point('persepolis', 'first'),
      point('persepolis', 'duplicate'),
      point('bad-coords', 'bad', [Number.NaN, 1]),
      point('pasargadae', 'ok'),
    ]), serverPins);
    expect(pins?.map((p) => p.slug)).toEqual(['persepolis', 'pasargadae']);
  });

  it('returns null for an empty or unusable collection (the caller keeps server pins)', () => {
    expect(pinsFromGeo(geo([]), serverPins)).toBeNull();
    expect(pinsFromGeo(geo([point(undefined, 'x')]), serverPins)).toBeNull();
  });

  it('preserves the server category/era and falls back to the feature category', () => {
    const enriched = [{ ...serverPins[0]!, category: 'cultural', era: 'هخامنشیان' }];
    const kept = pinsFromGeo(geo([point('persepolis', 'Persepolis')]), enriched);
    expect(kept?.[0]).toMatchObject({ category: 'cultural', era: 'هخامنشیان' });

    const fromFeature = pinsFromGeo(
      geo([{ ...point('fresh', 'Fresh'), properties: { slug: 'fresh', name: 'Fresh', category: 'natural' } }]),
      [],
    );
    expect(fromFeature?.[0]).toMatchObject({ slug: 'fresh', category: 'natural' });
  });
});
