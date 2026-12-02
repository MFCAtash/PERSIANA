/** schema.org JSON-LD builders (pure). Coordinates are emitted ONLY when verified — approximate positions are never published as data. */
export interface PlaceInput { name: string; url: string; locale: 'fa' | 'en'; description?: string; image?: string; coordinates?: [number, number] | null; coordinatesVerified: boolean }

export function placeLd(i: PlaceInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: i.name,
    url: i.url,
    inLanguage: i.locale,
    ...(i.description ? { description: i.description } : {}),
    ...(i.image ? { image: i.image } : {}),
    ...(i.coordinatesVerified && i.coordinates ? { geo: { '@type': 'GeoCoordinates', longitude: i.coordinates[0], latitude: i.coordinates[1] } } : {}),
  };
}

export function breadcrumbLd(items: { name: string; url?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({ '@type': 'ListItem', position: idx + 1, name: it.name, ...(it.url ? { item: it.url } : {}) })),
  };
}

/** JSON for an inline <script>: "<" is escaped so content can never close the tag */
export const safeJson = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
