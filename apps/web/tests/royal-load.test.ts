import { describe, expect, it } from 'vitest';
import { empireForKing, getEmpire, getEmpireSlugs, getEmpires, getKing, getKingSlugs, getKings, getRoyalReignRange, kingsOfEmpire } from '../src/lib/royal/load';

/**
 * The cached royal accessors (`lib/royal/load.ts`) sit on top of the filesystem loader
 * (`load-core`) and are what every royal page calls. Here they run against the real
 * archive, so the wiring (sort, lookup, empire membership) is exercised end to end.
 */
describe('royal archive accessors', () => {
  it('exposes every king and empire, sorted by content order', () => {
    const kings = getKings();
    const empires = getEmpires();
    expect(kings).toHaveLength(22);
    expect(empires).toHaveLength(9);
    expect(kings.map((k) => k.meta.order)).toEqual([...kings.map((k) => k.meta.order)].sort((a, b) => a - b));
    expect(empires.map((e) => e.meta.order)).toEqual([...empires.map((e) => e.meta.order)].sort((a, b) => a - b));
  });

  it('looks a king up by slug, and returns undefined otherwise', () => {
    const cyrus = getKing('cyrus-the-great');
    expect(cyrus?.meta.name_en).toBe('Cyrus the Great');
    expect(getKing('does-not-exist')).toBeUndefined();
    expect(getKingSlugs()).toContain('cyrus-the-great');
  });

  it('looks an empire up by slug, and returns undefined otherwise', () => {
    const achaemenid = getEmpire('achaemenid');
    expect(achaemenid).toBeDefined();
    expect(getEmpire('does-not-exist')).toBeUndefined();
    expect(getEmpireSlugs()).toContain('achaemenid');
  });

  it('lists exactly the kings that point at an empire, and [] for an unknown one', () => {
    const kings = kingsOfEmpire('achaemenid');
    expect(kings.length).toBeGreaterThan(0);
    expect(kings.every((k) => k.meta.empire === 'achaemenid')).toBe(true);
    expect(kingsOfEmpire('does-not-exist')).toEqual([]);
  });

  it('finds the empire a king belongs to', () => {
    const cyrus = getKing('cyrus-the-great')!;
    expect(empireForKing(cyrus)?.slug).toBe(cyrus.meta.empire);
  });

  it('covers every king reign with one archive-wide range', () => {
    const range = getRoyalReignRange();
    expect(range).not.toBeNull();
    expect(Number.isFinite(range?.start)).toBe(true);
    expect(Number.isFinite(range?.end)).toBe(true);
    expect(range!.start).toBeLessThan(range!.end);
  });
});
