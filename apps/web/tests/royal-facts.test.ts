import { describe, expect, it } from 'vitest';
import {
  coverOf,
  empireFacts,
  empireName,
  empireSpan,
  empireSummary,
  empireType,
  galleryOf,
  kingDynasty,
  kingFacts,
  kingName,
  kingReign,
  kingSummary,
  kingTitle,
  monogramOf,
  royalPath,
} from '../src/lib/royal';
import { empire, king } from './factories';

const k = king({
  slug: 'cyrus-the-great',
  name_fa: 'کوروش بزرگ',
  name_en: 'Cyrus the Great',
  dynasty_fa: 'هخامنشی',
  dynasty_en: 'Achaemenid',
  reign_fa: '۵۵۹ تا ۵۳۰',
  reign_en: '559-530',
  title_fa: 'بنیان‌گذار',
  title_en: 'Founder',
  summary_fa: 'خلاصهٔ فارسی',
  summary_en: 'English summary',
  facts: [{ key: 'زادگاه', value: 'انشان' }],
});

describe('king accessors', () => {
  it('localizes the name, dynasty, reign and summary', () => {
    expect(kingName(k, 'fa')).toBe('کوروش بزرگ');
    expect(kingName(k, 'en')).toBe('Cyrus the Great');
    expect(kingDynasty(k, 'en')).toBe('Achaemenid');
    expect(kingReign(k, 'fa')).toBe('۵۵۹ تا ۵۳۰');
    expect(kingSummary(k, 'en')).toBe('English summary');
    expect(kingTitle(k, 'fa')).toBe('بنیان‌گذار');
  });

  it('falls back to the Persian summary when the English one is missing', () => {
    const noEn = king({ slug: 'x', summary_fa: 'فقط فارسی' });
    expect(kingSummary(noEn, 'en')).toBe('فقط فارسی');
  });

  it('builds identity facts and appends the Persian-only extras only on the fa page', () => {
    const fa = kingFacts(k, 'fa');
    expect(fa.slice(0, 3).map((f) => f.key)).toEqual(['دودمان', 'دورهٔ حکومت', 'عنوان']);
    expect(fa.some((f) => f.key === 'زادگاه')).toBe(true);
    const en = kingFacts(k, 'en');
    expect(en.map((f) => f.key)).toEqual(['Dynasty', 'Reign', 'Title']);
    expect(en.some((f) => f.key === 'زادگاه')).toBe(false);
  });

  it('omits the title row when the king has no recorded title', () => {
    const noTitle = king({ slug: 'y' });
    expect(kingFacts(noTitle, 'fa').map((f) => f.key)).toEqual(['دودمان', 'دورهٔ حکومت']);
  });
});

describe('empire accessors', () => {
  const e = empire({
    slug: 'achaemenid',
    name_fa: 'شاهنشاهی هخامنشی',
    name_en: 'Achaemenid Empire',
    type_fa: 'شاهنشاهی',
    type_en: 'Empire',
    span_fa: '۵۵۹ تا ۳۳۰ پ.م',
    span_en: '559-330 BCE',
    founder_fa: 'کوروش بزرگ',
    capital_fa: 'پاسارگاد',
    summary_fa: 'خلاصه',
    facts: [{ key: 'نظام', value: 'ساتراپی' }],
  });

  it('localizes name, type, span and summary', () => {
    expect(empireName(e, 'fa')).toBe('شاهنشاهی هخامنشی');
    expect(empireType(e, 'en')).toBe('Empire');
    expect(empireSpan(e, 'fa')).toBe('۵۵۹ تا ۳۳۰ پ.م');
    expect(empireSummary(e, 'en')).toBe('خلاصه'); // no English summary → Persian
  });

  it('builds facts and appends Persian-only extras on fa only', () => {
    expect(empireFacts(e, 'fa').map((f) => f.key)).toEqual(['گونه', 'دوره', 'بنیان‌گذار', 'پایتخت(ها)', 'نظام']);
    expect(empireFacts(e, 'en').map((f) => f.key)).toEqual(['Type', 'Period', 'Founder', 'Capital(s)']);
  });
});

describe('royal image helpers', () => {
  it('returns a cover and only gallery images that have a src', () => {
    const cover = { src: '/royal/kings/cyrus/cover.jpg', alt_fa: 'کوروش' };
    const kk = king({ slug: 'cyrus-the-great', cover, gallery: [{ src: '/royal/kings/cyrus/a.jpg', alt_fa: 'a' }, { src: '', alt_fa: 'empty' }] });
    expect(coverOf(kk.meta)).toEqual(cover);
    expect(galleryOf(kk.meta).map((i) => i.src)).toEqual(['/royal/kings/cyrus/a.jpg']);
    expect(coverOf({})).toBeUndefined();
  });

  it('uses a monogram when set, otherwise the first letter of the name', () => {
    expect(monogramOf({ monogram: 'ک' }, 'کوروش')).toBe('ک');
    expect(monogramOf({ monogram: '  ' }, 'کوروش')).toBe('ک');
    expect(monogramOf({}, 'دارا')).toBe('د');
    expect(monogramOf({}, '   ')).toBe('—');
  });

  it('builds a locale-less royal path', () => {
    expect(royalPath('kings', 'cyrus-the-great')).toBe('/kings/cyrus-the-great');
    expect(royalPath('empires', 'achaemenid')).toBe('/empires/achaemenid');
  });
});
