import { describe, expect, it } from 'vitest';
import { formatAxisYear, parseYearRangeFa, toAsciiDigits } from '../src/lib/royal/years';

describe('royal year parsing', () => {
  it('converts Persian and Arabic-Indic digits', () => {
    expect(toAsciiDigits('۱۲۳۴٥٦')).toBe('123456');
  });

  it('reads a two-bound BCE range (era word only once)', () => {
    expect(parseYearRangeFa('۵۵۹ تا ۵۳۰ پیش از میلاد')).toEqual({ start: -559, end: -530 });
    expect(parseYearRangeFa('حدود ۵۵۰ تا ۳۳۰ پیش از میلاد')).toEqual({ start: -550, end: -330 });
  });

  it('reads a two-bound CE range', () => {
    expect(parseYearRangeFa('۲۲۴ تا ۶۵۱ میلادی')).toEqual({ start: 224, end: 651 });
    expect(parseYearRangeFa('۱۹۲۵ تا ۱۹۷۹ میلادی')).toEqual({ start: 1925, end: 1979 });
  });

  it('reads a range that crosses the era boundary', () => {
    expect(parseYearRangeFa('حدود ۲۴۷ پیش از میلاد تا ۲۲۴ میلادی')).toEqual({ start: -247, end: 224 });
  });

  it('reads a BC→AD boundary range that ends just before the era', () => {
    expect(parseYearRangeFa('۳۷ تا ۲ پیش از میلاد')).toEqual({ start: -37, end: -2 });
  });

  it('falls back to a single year and rejects digit-free text', () => {
    expect(parseYearRangeFa('۱۲۴ میلادی')).toEqual({ start: 124, end: 124 });
    expect(parseYearRangeFa('بی‌تاریخ')).toBeNull();
    expect(parseYearRangeFa('')).toBeNull();
    expect(parseYearRangeFa('حدود')).toBeNull();
  });

  it('formats axis years per locale', () => {
    expect(formatAxisYear(-500, 'fa')).toBe('۵۰۰ ق.م');
    expect(formatAxisYear(250, 'fa')).toBe('۲۵۰ م');
    expect(formatAxisYear(-500, 'en')).toBe('500 BCE');
  });
});
