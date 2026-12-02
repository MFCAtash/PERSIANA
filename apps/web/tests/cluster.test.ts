import { describe, expect, it } from 'vitest';
import { CLUSTER_MIN_PINS, clusterPins } from '@/lib/cluster';

const P = (slug: string, x: number, y: number) => ({ slug, x, y });

describe('clusterPins', () => {
  it('radius 0 keeps every pin on its own, even identical points', () => {
    const out = clusterPins([P('a', 10, 10), P('b', 10, 10), P('c', 200, 200)], 0);
    expect(out.map((c) => c.members.length)).toEqual([1, 1, 1]);
    expect(out.map((c) => c.id)).toEqual(['a', 'b', 'c']);
  });
  it('merges pins closer than the radius and keeps distant ones apart', () => {
    const out = clusterPins([P('a', 10, 10), P('b', 20, 10), P('c', 300, 300)], 26);
    expect(out).toHaveLength(2);
    const merged = out.find((c) => c.members.length === 2)!;
    expect(merged.members).toEqual(['a', 'b']);
    expect(merged.id).toBe('cluster-a');
    expect([merged.x, merged.y]).toEqual([15, 10]);
  });
  it('is deterministic regardless of input order and loses no pin', () => {
    const pins = [P('d', 50, 50), P('a', 10, 10), P('c', 55, 52), P('b', 14, 12)];
    const one = clusterPins(pins, 26);
    const two = clusterPins([...pins].reverse(), 26);
    expect(two).toEqual(one);
    expect(one.flatMap((c) => c.members).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('clustering threshold is above today\'s 10 works', () => {
    expect(CLUSTER_MIN_PINS).toBeGreaterThan(10);
  });
});
