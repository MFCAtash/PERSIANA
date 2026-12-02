/**
 * Pin clustering for the Explore map (roadmap 7.12, ADR-0016). Pure and deterministic (same input => same output between builds).
 * Works in the map's own projected pixel space (viewBox 660x580), so the radius is a visual distance.
 * With 10 works nothing overlaps: clustering switches on only from CLUSTER_MIN_PINS pins, so today the map is unchanged.
 */
export interface PinPoint { slug: string; x: number; y: number }
export interface Cluster { id: string; x: number; y: number; members: string[] }

export const CLUSTER_MIN_PINS = 24;
export const CLUSTER_RADIUS = 26;

export function clusterPins(pins: PinPoint[], radius: number): Cluster[] {
  const sorted = [...pins].sort((a, b) => a.slug.localeCompare(b.slug));
  const groups: { sx: number; sy: number; members: string[] }[] = [];
  for (const p of sorted) {
    let hit: (typeof groups)[number] | undefined;
    if (radius > 0) {
      let best = Infinity;
      for (const g of groups) {
        const d = Math.hypot(g.sx / g.members.length - p.x, g.sy / g.members.length - p.y);
        if (d <= radius && d < best) { best = d; hit = g; }
      }
    }
    if (hit) { hit.sx += p.x; hit.sy += p.y; hit.members.push(p.slug); } else groups.push({ sx: p.x, sy: p.y, members: [p.slug] });
  }
  return groups.map((g) => ({
    id: g.members.length === 1 ? g.members[0]! : `cluster-${g.members[0]!}`,
    x: Math.round(g.sx / g.members.length),
    y: Math.round(g.sy / g.members.length),
    members: g.members,
  }));
}
