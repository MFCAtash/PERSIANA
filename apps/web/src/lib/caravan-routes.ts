/**
 * E-09 «مسیر کاروان» — thematic routes built from already published works.
 * Static, local data: no network, no tracking. Slugs are validated by the build
 * when a route is rendered (an unknown slug is filtered out by the caller).
 */
export interface CaravanRoute {
  id: string;
  title_fa: string;
  title_en: string;
  province_fa: string;
  summary_fa: string;
  slugs: string[];
}

export const CARAVAN_ROUTES: CaravanRoute[] = [
  {
    id: 'three-days-persepolis',
    title_fa: 'سه روز در تخت جمشید',
    title_en: 'Three days in Persepolis',
    province_fa: 'فارس',
    summary_fa: 'پلکان آپادانا، دروازهٔ ملل و کتیبه‌های شاهان هخامنشی.',
    slugs: ['persepolis', 'pasargadae'],
  },
  {
    id: 'half-world',
    title_fa: 'نیم جهان در یک روز',
    title_en: 'Half the world in one day',
    province_fa: 'اصفهان',
    summary_fa: 'میدان نقش جهان، مسجد شاه و باغ ایرانی.',
    slugs: ['naqsh-e-jahan', 'persian-garden'],
  },
  {
    id: 'water-and-desert',
    title_fa: 'آب و کویر',
    title_en: 'Water and the desert',
    province_fa: 'خوزستان و سمنان',
    summary_fa: 'سامانهٔ آبی شوشتر و طاقچه‌های کوهستانی.',
    slugs: ['shushtar-hydraulic-system', 'takht-e-soleyman'],
  },
  {
    id: 'caravan-stones',
    title_fa: 'سنگ و کاروان',
    title_en: 'Stone and caravan',
    province_fa: 'کرمانشاه',
    summary_fa: 'کتیبهٔ بیستون و یادمان‌های اولین راههای تاریخی.',
    slugs: ['bisotun', 'hyrcanian-forests'],
  },
];
