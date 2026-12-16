'use client';
import { useTranslations } from 'next-intl';
import { otherLocale, type Locale } from '@persiana/shared-utils';
import { Link, usePathname } from '@/i18n/navigation';

/**
 * The header's language control. It keeps the current path and switches only the
 * locale segment, so the visitor lands on the same page in the other language.
 * The full language name is visible on wide screens and the short code on narrow ones.
 */
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const c = useTranslations('Common');
  const other = otherLocale(locale);
  const label = c('switchTo');
  const code = other === 'fa' ? 'FA' : 'EN';
  // The full name is visible on wide screens and only the short code on narrow ones, so the
  // accessible name must contain both. axe's label-content-name-mismatch check strips
  // parentheticals, so the code has to be a plain token ("English EN"), not "(EN)".
  const name = `${label} ${code}`;
  return (
    <Link
      className="he-lang lang"
      href={pathname}
      locale={other}
      lang={other}
      hrefLang={other}
      aria-label={name}
      title={name}
    >
      <svg className="he-lang-globe" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M3.4 9.2h17.2M3.4 14.8h17.2M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <span className="he-lang-name">{label}</span>
      <span className="he-lang-code" aria-hidden="true">{code}</span>
    </Link>
  );
}
