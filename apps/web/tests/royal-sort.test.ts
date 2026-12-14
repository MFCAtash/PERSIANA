import { describe, expect, it } from 'vitest';
import { ROYAL_SORTS, sortRoyal, type SortableEntry } from '../src/lib/royal/sort';

const item = (name: string, startYear: number | null): SortableEntry => ({ name, startYear });
const byName = (a: string, b: string): number => a.localeCompare(b);

describe('royal archive sorting', () => {
  const items = [item('Khosrow', 531), item('Cyrus', -559), item('Ashurbanipal', null), item('Darius', -522)];

  it('keeps the archive order for "archive"', () => {
    expect(sortRoyal(items, 'archive', byName)).toEqual(items);
  });

  it('orders chronologically (BCE first) and sends unknown dates last', () => {
    expect(sortRoyal(items, 'chronology', byName).map((i) => i.name)).toEqual(['Cyrus', 'Darius', 'Khosrow', 'Ashurbanipal']);
  });

  it('orders newest-first but still keeps unknown dates last', () => {
    expect(sortRoyal(items, 'recent', byName).map((i) => i.name)).toEqual(['Khosrow', 'Darius', 'Cyrus', 'Ashurbanipal']);
  });

  it('handles several unknown dates without disturbing the dated order', () => {
    const withTwoUnknown = [...items, item('Unknown', null)];
    expect(sortRoyal(withTwoUnknown, 'recent', byName).slice(0, 3).map((i) => i.name)).toEqual(['Khosrow', 'Darius', 'Cyrus']);
    expect(sortRoyal(withTwoUnknown, 'recent', byName).slice(3)).toHaveLength(2);
  });

  it('orders by the supplied name comparator', () => {
    expect(sortRoyal(items, 'name', byName).map((i) => i.name)).toEqual(['Ashurbanipal', 'Cyrus', 'Darius', 'Khosrow']);
  });

  it('never mutates the input array', () => {
    const copy = [...items];
    sortRoyal(items, 'name', byName);
    expect(items).toEqual(copy);
  });

  it('exposes exactly the four sorts', () => {
    expect(ROYAL_SORTS).toEqual(['archive', 'chronology', 'recent', 'name']);
  });
});