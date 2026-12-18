import { describe, expect, it } from 'vitest';
import { reignRange, spanToPercent } from '../src/lib/royal/span';

describe('spanToPercent', () => {
  it('maps a full-width span to the whole track', () => {
    expect(spanToPercent(0, 100, 0, 100)).toEqual({ left: 0, width: 100 });
  });

  it('places a quarter-to-three-quarters span', () => {
    expect(spanToPercent(25, 75, 0, 100)).toEqual({ left: 25, width: 50 });
  });

  it('keeps a one-year (zero-width) reign visible', () => {
    expect(spanToPercent(50, 50, 0, 100)).toEqual({ left: 50, width: 1.5 });
  });

  it('normalises an inverted start/end', () => {
    expect(spanToPercent(80, 20, 0, 100)).toEqual({ left: 20, width: 60 });
  });

  it('clamps a span that falls entirely outside the axis', () => {
    expect(spanToPercent(-100, -50, 0, 100)).toEqual({ left: 0, width: 1.5 });
  });

  it('returns an empty bar for a degenerate axis', () => {
    expect(spanToPercent(0, 10, 0, 0)).toEqual({ left: 0, width: 0 });
  });

  it('ignores non-finite input', () => {
    expect(spanToPercent(Number.NaN, 10, 0, 100)).toEqual({ left: 0, width: 0 });
  });
});

describe('reignRange', () => {
  it('is the union of every span', () => {
    expect(reignRange([{ start: -600, end: -530 }, { start: 1500, end: 1600 }])).toEqual({ start: -600, end: 1600 });
  });

  it('skips empty entries and is null when nothing is left', () => {
    expect(reignRange([null, undefined])).toBeNull();
    expect(reignRange([{ start: -1, end: 1 }, null])).toEqual({ start: -1, end: 1 });
  });

  it('ignores spans with non-finite bounds', () => {
    expect(reignRange([{ start: Number.NaN, end: 1 }, { start: 0, end: Number.POSITIVE_INFINITY }])).toBeNull();
    expect(reignRange([{ start: Number.NaN, end: 1 }, { start: -10, end: 5 }])).toEqual({ start: -10, end: 5 });
  });
});