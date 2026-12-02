import { describe, expect, it } from 'vitest';
import { circlePath, diamondPath, rosettePath, starPath, starRatio, steppedMerlonPath } from '../src';
// @ts-expect-error — plain .mjs source of the build-time SVG library
import * as lib from '../svg-library/src/geometry.mjs';
import { clampPoints, patternTilePaths } from '../src/signature/PersianPattern';
import { friezeTile } from '../src/signature/FriezeStrip';

describe('geometry (typed port)', () => {
  it('khatam ratio {8/2} ≈ 0.7654', () => expect(starRatio(8, 2)).toBeCloseTo(0.7654, 4));
  it('produces identical path data to the .mjs library', () => {
    expect(starPath(50, 50, 40, 8, 2, -90)).toBe(lib.starPath(50, 50, 40, 8, 2, -90));
    expect(rosettePath(16, 16, { petals: 8, R: 14, w: 4 })).toBe(lib.rosettePath(16, 16, { petals: 8, R: 14, w: 4 }));
    expect(steppedMerlonPath(4, 20)).toBe(lib.steppedMerlonPath(4, 20));
    expect(circlePath(10, 10, 3)).toBe(lib.circlePath(10, 10, 3));
    expect(diamondPath(5, 5, 2)).toBe(lib.diamondPath(5, 5, 2));
  });
  it('star has 2n vertices', () => expect((starPath(0, 0, 10, 12, 2).match(/L/g) ?? []).length + 1).toBe(24));
});

describe('PersianPattern tile', () => {
  it('clamps points to 6–16', () => { expect(clampPoints(2)).toBe(6); expect(clampPoints(40)).toBe(16); expect(clampPoints(8.4)).toBe(8); });
  it('is deterministic and varies with parameters', () => {
    const a = patternTilePaths({ points: 8, scale: 96 });
    expect(patternTilePaths({ points: 8, scale: 96 })).toEqual(a);
    expect(patternTilePaths({ points: 12, scale: 96 }).main).not.toBe(a.main);
    expect(patternTilePaths({ variant: 'rosette', points: 8, scale: 96 }).main).not.toBe(a.main);
  });
  it('never produces NaN even for extreme steps', () => expect(patternTilePaths({ points: 6, step: 9 }).main).not.toContain('NaN'));
});

describe('frieze tiles', () => {
  it.each(['stepped', 'rosette-chain', 'pearl'] as const)('%s has width and path data', (v) => {
    const t = friezeTile(v);
    expect(t.w).toBeGreaterThan(0);
    expect(t.d.startsWith('M')).toBe(true);
    expect(t.d).not.toContain('NaN');
  });
});
