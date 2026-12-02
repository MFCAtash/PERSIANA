import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import type { Theme } from './primitives';

/**
 * Haft-Eghlim v2 · maqam (مقام) = a lighting temperature for a page or a section.
 * A maqam never switches the page theme (ADR-0003); it re-points the semantic
 * colour tokens for its subtree via maqams.css. All six pair with dark or
 * editorial, so a section maqam must match the page's light level.
 */
/** The nine base maqams from the first Haft-Eghlim layer. */
export const CORE_MAQAMS = [
  'lapis-night',
  'isfahan-turquoise',
  'adobe-sun',
  'garden-pomegranate',
  'ivory-gold',
  'marble-cinnabar',
  'carpet-lapis',
  'kashi-turquoise',
  'carpet-cinnabar',
] as const;

/** The twelve art-and-architecture theme families (ADR-0019). */
export const THEME_FAMILY_NAMES = [
  'persepolis-stone',
  'naqsh-tile',
  'chogha-adobe',
  'pasargadae-green',
  'bisotun-stone',
  'takht-fire',
  'armenian-basalt',
  'shushtar-water',
  'persian-garden',
  'hyrcanian-mist',
  'safavid-isfahani',
  'sasanian-silver',
] as const;

export const MAQAMS = [...CORE_MAQAMS, ...THEME_FAMILY_NAMES] as const;

export type ThemeFamilyName = (typeof THEME_FAMILY_NAMES)[number];
export type MaqamName = (typeof MAQAMS)[number];
export type ThemeFamilyMode = 'cinematic' | 'editorial';

export interface MaqamMeta {
  /** Persian display name (docs, storybook). */
  fa: string;
  /** English display name. */
  en: string;
  /** Which fixed page theme this maqam belongs to. */
  theme: Theme;
  /** Where the system uses it by default. */
  use: string;
}

export const MAQAM_META: Record<MaqamName, MaqamMeta> = {
  'lapis-night': { fa: 'شب لاجوردی', en: 'Lapis Night', theme: 'dark', use: 'خانه / هیرو' },
  'isfahan-turquoise': { fa: 'فیروزهٔ اصفهان', en: 'Isfahan Turquoise', theme: 'dark', use: 'کاوش / نقشه' },
  'adobe-sun': { fa: 'خشت و آفتاب', en: 'Adobe Sun', theme: 'editorial', use: 'معماری / تاریخ' },
  'garden-pomegranate': { fa: 'باغ و انار', en: 'Garden Pomegranate', theme: 'dark', use: 'گالری / ژورنال' },
  'ivory-gold': { fa: 'عاج و طلا', en: 'Ivory Gold', theme: 'editorial', use: 'جزئیات اثر (پیش‌فرض تحریریه)' },
  'marble-cinnabar': { fa: 'مرمر و شنگرف', en: 'Marble Cinnabar', theme: 'editorial', use: 'صفحات ویژه / چاپ' },
  'carpet-lapis': { fa: 'قالیِ لاجورد', en: 'Carpet of Lapis', theme: 'dark', use: 'ترنج قالی · ایندکس آثار' },
  'kashi-turquoise': { fa: 'کاشیِ فیروزه', en: 'Tile of Isfahan', theme: 'dark', use: 'موزاییک کاشی · نقشه' },
  'carpet-cinnabar': { fa: 'قالیِ شنگرف', en: 'Carpet of Cinnabar', theme: 'editorial', use: 'فرش سرخ · پوستر و چاپ' },
  'persepolis-stone': { fa: 'سنگ و زر', en: 'Stone and Gold', theme: 'dark', use: 'تخت جمشید' },
  'naqsh-tile': { fa: 'فیروزه و کاشی', en: 'Turquoise and Tile', theme: 'dark', use: 'نقش جهان' },
  'chogha-adobe': { fa: 'گل و آفتاب', en: 'Adobe and Sun', theme: 'editorial', use: 'چغازنبیل' },
  'pasargadae-green': { fa: 'آرامش سبز و سنگ', en: 'Green Calm and Stone', theme: 'editorial', use: 'پاسارگاد' },
  'bisotun-stone': { fa: 'سنگنگاره و ابر', en: 'Relief and Cloud', theme: 'dark', use: 'بیستون' },
  'takht-fire': { fa: 'آتش و آیینه', en: 'Fire and Mirror', theme: 'dark', use: 'تخت سلیمان' },
  'armenian-basalt': { fa: 'سنگ سیاه و سرخ آجری', en: 'Basalt and Brick', theme: 'dark', use: 'مجموعههای ارمنی' },
  'shushtar-water': { fa: 'آب و آسیاب', en: 'Water and Mill', theme: 'dark', use: 'شوشتر' },
  'persian-garden': { fa: 'چهارباغ', en: 'Chahar Bagh', theme: 'dark', use: 'باغ ایرانی' },
  'hyrcanian-mist': { fa: 'مه و سبز', en: 'Mist and Green', theme: 'editorial', use: 'جنگلهای هیرکانی' },
  'safavid-isfahani': { fa: 'اصفهانی', en: 'Safavid Isfahani', theme: 'editorial', use: 'صفوی · صفحات ویژه' },
  'sasanian-silver': { fa: 'نقره و مروارید', en: 'Silver and Pearl', theme: 'editorial', use: 'ساسانی · صفحات ویژه' },
};

/** The maqam each fixed theme falls back to when a page sets none. */
export function defaultMaqamForTheme(theme: Theme): MaqamName {
  return theme === 'dark' ? 'lapis-night' : 'ivory-gold';
}

export interface MaqamProps extends Omit<ComponentPropsWithoutRef<'div'>, 'color'> {
  name: MaqamName;
  /** Cinematic (dark) or editorial (light) mode of a theme family. */
  mode?: ThemeFamilyMode;
  /** Render as section/article when the wrapper is semantic. Default div. */
  as?: Extract<ElementType, 'div' | 'section' | 'article' | 'aside' | 'header' | 'footer'>;
  children: ReactNode;
}

/** Scoped maqam surface. Paints its own canvas and re-points all semantic colour tokens. */
export function Maqam({ name, mode, as: Tag = 'div', className, children, ...rest }: MaqamProps) {
  return (
    <Tag className={cn('ui-maqam', className)} data-maqam={name} data-mode={mode} {...rest}>
      {children}
    </Tag>
  );
}

/** Which theme family (maqam) belongs to a work slug. Always falls back safely. */
export function maqamForWork(slug: string, theme: Theme = 'dark'): MaqamName {
  const bySlug: Record<string, MaqamName> = {
    persepolis: 'persepolis-stone',
    'naqsh-e-jahan': 'naqsh-tile',
    'chogha-zanbil': 'chogha-adobe',
    pasargadae: 'pasargadae-green',
    bisotun: 'bisotun-stone',
    'takht-e-soleyman': 'takht-fire',
    'armenian-monastic-ensembles': 'armenian-basalt',
    'shushtar-hydraulic-system': 'shushtar-water',
    'persian-garden': 'persian-garden',
    'hyrcanian-forests': 'hyrcanian-mist',
  };
  return bySlug[slug] ?? defaultMaqamForTheme(theme);
}

export type SealState = 'verified' | 'draft' | 'unknown';

const SEAL_LABEL: Record<SealState, string> = {
  verified: 'تأییدشده',
  draft: 'پیش‌نویس',
  unknown: 'نامعلوم',
};

/**
 * «مُهر» content seal: provenance at a glance. The state is real text, not colour alone
 * (WCAG 1.4.1); the diamond is decorative.
 */
export function MaqamBadge({ state = 'unknown', children, className }: { state?: SealState; children?: ReactNode; className?: string }) {
  return (
    <span className={cn('he-seal', className)} data-state={state}>
      <span className="he-seal-mark" aria-hidden="true" />
      <span className="he-seal-text">{children ?? SEAL_LABEL[state]}</span>
    </span>
  );
}

/** Non-visual helper for documentation pages and tests. */
export function isMaqamName(value: string): value is MaqamName {
  return (MAQAMS as readonly string[]).includes(value);
}

export function isThemeFamily(value: string): value is ThemeFamilyName {
  return (THEME_FAMILY_NAMES as readonly string[]).includes(value);
}
