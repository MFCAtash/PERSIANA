/** Schematic Iran outline (lon,lat) — approximate, for layout only. NOT a boundary claim (ADR-0002, anti-cliché list). */
export const IRAN_OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [44, 39.4], [44.8, 39.7], [45.5, 38.9], [46.5, 38.9], [48, 38.8], [48.9, 38.4], [49.5, 37.6], [50.3, 37], [51.5, 36.8],
  [53, 36.9], [54, 37.3], [55, 37.2], [56, 38], [57.2, 38.2], [58.5, 37.7], [60, 36.6], [60.8, 34.5], [60.5, 33.6],
  [60.9, 31.5], [61.7, 31.4], [61.8, 30], [62.5, 29.4], [61.5, 28], [62.4, 26.6], [63.2, 25.2], [61.6, 25.1], [59, 25.4],
  [57.3, 25.7], [56.4, 27.1], [54.5, 26.6], [52.5, 27.5], [51, 28.8], [50.2, 30.1], [48.9, 30.2], [48, 30], [47.7, 31],
  [46.1, 32.9], [45.4, 33.9], [45.5, 35], [44.8, 36.5], [44.1, 37.5], [44.4, 38.4],
];
export const MAP_VIEWBOX = { width: 660, height: 580 } as const;

/** [lng, lat] -> [x, y] in the 660×580 viewBox (≈ equal-area feel at Iran's latitude: y-scale/x-scale ≈ 1.17) */
export function project(lng: number, lat: number): [number, number] {
  return [Math.round(30 + (lng - 43.5) * 30), Math.round(30 + (40.2 - lat) * 35)];
}
export function outlinePath(): string {
  return 'M' + IRAN_OUTLINE.map(([lng, lat]) => project(lng, lat).join(' ')).join('L') + 'Z';
}
/** Ray-casting point-in-polygon, used by tests to keep every work's pin inside the outline. */
export function insideOutline(lng: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = IRAN_OUTLINE.length - 1; i < IRAN_OUTLINE.length; j = i++) {
    const [xi, yi] = IRAN_OUTLINE[i]!;
    const [xj, yj] = IRAN_OUTLINE[j]!;
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
