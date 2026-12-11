import { describe, expect, it } from 'vitest';
import { PIN_MIN_GAP, declutterPins } from '@/lib/pin-layout';

const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('declutterPins', () => {
  it('leaves pins that already have room exactly where they are', () => {
    const input = [{ slug: 'a', x: 0, y: 0 }, { slug: 'b', x: 100, y: 100 }];
    expect(declutterPins(input)).toEqual(input);
  });

  it('pushes overlapping pins until every target is clear', () => {
    const out = declutterPins([
      { slug: 'persepolis', x: 100, y: 100 },
      { slug: 'pasargadae', x: 106, y: 98 },
      { slug: 'shushtar', x: 104, y: 103 },
    ]);
    expect(out).toHaveLength(3);
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        expect(gap(out[i]!, out[j]!)).toBeGreaterThanOrEqual(PIN_MIN_GAP - 0.05);
      }
    }
  });

  it('separates two pins that project onto the same pixel', () => {
    const out = declutterPins([{ slug: 'a', x: 10, y: 10 }, { slug: 'b', x: 10, y: 10 }]);
    expect(gap(out[0]!, out[1]!)).toBeGreaterThanOrEqual(PIN_MIN_GAP - 0.05);
  });

  it('is deterministic and keeps input order', () => {
    const input = [{ slug: 'b', x: 10, y: 10 }, { slug: 'a', x: 10, y: 10 }, { slug: 'c', x: 400, y: 400 }];
    const first = declutterPins(input);
    const second = declutterPins(input.map((p) => ({ ...p })));
    expect(first).toEqual(second);
    expect(first.map((p) => p.slug)).toEqual(['b', 'a', 'c']);
    expect(first[2]).toEqual({ slug: 'c', x: 400, y: 400 });
  });
});
