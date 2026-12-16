import type { GeoJson } from '@persiana/api-client';
import type { HeritagePin } from '@/components/HeritageImageMap';

/**
 * Convert the API GeoJSON into map pins, keeping the server-rendered pin data for anything the
 * GeoJSON does not carry (a localized province label) and for documents whose name is missing.
 *
 * Returns null when the collection has no usable feature: a live API with an empty index must not
 * wipe the server-rendered static pins off the map.
 */
export function pinsFromGeo(geo: GeoJson, serverPins: HeritagePin[]): HeritagePin[] | null {
  const bySlug = new Map(serverPins.map((p) => [p.slug, p]));
  const seen = new Set<string>();
  const pins: HeritagePin[] = [];
  for (const feature of geo.features) {
    const slug = feature.properties.slug;
    if (!slug || seen.has(slug)) continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    seen.add(slug);
    const server = bySlug.get(slug);
    const name = feature.properties.name?.trim() || server?.name || slug;
    const category = server?.category ?? feature.properties.category;
    pins.push({
      slug,
      name,
      lng,
      lat,
      ...(server?.province ? { province: server.province } : {}),
      ...(category ? { category } : {}),
      ...(server?.era ? { era: server.era } : {}),
    });
  }
  return pins.length > 0 ? pins : null;
}
