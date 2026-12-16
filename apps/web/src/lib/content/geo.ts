import 'server-only';
import type { Locale } from '@persiana/shared-utils';
import { workName, getWorks } from './works';

/** GeoJSON FeatureCollection for the static map (no API; ADR-0001 fallback). */
export function buildGeoJson(locale: Locale) {
  return {
    type: 'FeatureCollection' as const,
    features: getWorks().flatMap((w) =>
      w.coordinates
        ? [{
            type: 'Feature' as const,
            id: w.slug,
            geometry: { type: 'Point' as const, coordinates: w.coordinates },
            properties: {
              slug: w.slug,
              name: workName(w, locale),
              category: w.meta.category,
              province: w.meta.province ?? '',
              period: w.meta.period ?? '',
              civilization: w.meta.civilization ?? '',
              approximate: !w.coordinatesVerified,
            },
          }]
        : [],
    ),
  };
}
