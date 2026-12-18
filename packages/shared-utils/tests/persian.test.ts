import { describe, expect, it } from 'vitest';
import { cn, dirOf, hasPersianScript, isLocale, localizeDigits, normalizeFa, otherLocale, pick, toEnDigits, toFaDigits } from '../src';

describe('digits', () => {
  it('converts both ways', () => {
    expect(toFaDigits(1979)).toBe('۱۹۷۹');
    expect(toEnDigits('۱۹۷۹ و ٢٠٢٦')).toBe('1979 و 2026');
  });
  it('localizes by locale', () => {
    expect(localizeDigits('12', 'fa')).toBe('۱۲');
    expect(localizeDigits('۱۲', 'en')).toBe('12');
  });
});

describe('normalizeFa', () => {
  it('unifies Arabic and Persian letterforms', () => {
    expect(normalizeFa('كتاب علي')).toBe(normalizeFa('کتاب علی'));
  });
  it('removes diacritics, tatweel and ZWNJ', () => {
    expect(normalizeFa('مِیراث')).toBe('میراث');
    expect(normalizeFa('میـراث')).toBe('میراث');
    expect(normalizeFa('می‌خواهم')).toBe(normalizeFa('میخواهم'));
  });
  it('folds alef variants and lower-cases Latin', () => {
    expect(normalizeFa('آبادان')).toBe('ابادان');
    expect(normalizeFa('Persepolis ')).toBe('persepolis');
  });
  it('turns digits into Latin and collapses spaces', () => {
    expect(normalizeFa('سال   ۱۹۷۹')).toBe('سال 1979');
  });
  it('respects options', () => {
    expect(normalizeFa('آب', { foldAlef: false })).toBe('آب');
    expect(normalizeFa('می‌خواهم', { stripJoiners: false })).toBe('می خواهم');
    expect(normalizeFa('Persepolis', { lowerLatin: false })).toBe('Persepolis');
  });
  it('is idempotent', () => {
    const once = normalizeFa('تَخت‌ِ جَمشيد ۱۹۷۹');
    expect(normalizeFa(once)).toBe(once);
  });
  it('strips NUL bytes (PostgreSQL text parameters reject 0x00)', () => {
    expect(normalizeFa('a\u0000b')).toBe('ab');
    expect(normalizeFa('\u0000')).toBe('');
  });
});

describe('locale + cn', () => {
  it('dir and other locale', () => {
    expect(dirOf('fa')).toBe('rtl');
    expect(dirOf('en')).toBe('ltr');
    expect(otherLocale('fa')).toBe('en');
    expect(otherLocale('en')).toBe('fa');
  });
  it('isLocale accepts only the supported locale codes', () => {
    expect(isLocale('fa')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(2)).toBe(false);
  });
  it('pick with fallback', () => {
    expect(pick({ fa: 'الف' }, 'en', 'fa')).toBe('الف');
    expect(pick({ fa: 'الف' }, 'en')).toBeUndefined();
  });
  it('cn joins truthy values', () => {
    expect(cn('a', false, ['b', null], { c: true, d: false }, 0)).toBe('a b c 0');
  });
  it('hasPersianScript', () => {
    expect(hasPersianScript('Persepolis')).toBe(false);
    expect(hasPersianScript('پارسه')).toBe(true);
  });
});
