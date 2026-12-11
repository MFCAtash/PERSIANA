/**
 * Declutter map pins so their pointer targets never overlap (WCAG 2.2 target size,
 * 2.5.8). Two works a few kilometres apart collapse into the same few pixels on a
 * country-scale map, which makes their 26px markers overlap. We keep the geographic
 * projection and only push overlapping pins apart by as little as the gap needs;
 * the map is already labelled "approximate".
 *
 * Pure and deterministic: the same points and gap always produce the same output,
 * so the static HTML and the hydrated client agree.
 */
export interface PinPosition {
  slug: string;
  x: number;
  y: number;
}

/** Centre-to-centre distance in CSS pixels: 26px target + 6px breathing room. */
export const PIN_MIN_GAP = 32;

/** Stable pseudo-direction for two pins that project onto exactly the same point. */
function fallbackAngle(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) hash = (hash * 31 + slug.charCodeAt(i)) % 360;
  return (hash * Math.PI) / 180;
}

export function declutterPins(points: readonly PinPosition[], minDistance = PIN_MIN_GAP): PinPosition[] {
  const out = points.map((p) => ({ ...p }));
  // Relaxation: every violating pair is pushed apart in turn until none overlap.
  // Pairs with slack never move, so separated pins stay exactly on their coordinates.
  for (let pass = 0; pass < 300; pass += 1) {
    let moved = false;
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const a = out[i]!;
        const b = out[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= minDistance) continue;
        if (d < 0.01) {
          const angle = fallbackAngle(`${a.slug}|${b.slug}`);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
        } else {
          dx /= d;
          dy /= d;
        }
        const push = (minDistance - Math.min(d, minDistance)) / 2 + 0.005;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}
