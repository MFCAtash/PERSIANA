import { describe, expect, it } from 'vitest';
import en from '../messages/en.json';
import fa from '../messages/fa.json';

const keys = (o: unknown, p = ''): string[] =>
  Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

describe('messages', () => {
  it('fa and en have identical keys', () => {
    expect(keys(fa).sort()).toEqual(keys(en).sort());
  });
  it('no empty strings', () => {
    for (const k of [...keys(fa), ...keys(en)]) expect(k.length).toBeGreaterThan(0);
    const empty = (o: unknown): boolean => Object.values(o as Record<string, unknown>).some((v) => (typeof v === 'string' ? v.trim() === '' : empty(v)));
    expect(empty(fa) || empty(en)).toBe(false);
  });
});
