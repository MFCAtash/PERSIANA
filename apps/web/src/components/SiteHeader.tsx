'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { GlassHeader, IwanMobileMenu } from '@persiana/ui/components/NavigationClient';
import { ThemeSwitcher } from '@persiana/ui/components/ThemeSwitcher';
import type { Theme } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { BrandMark } from './BrandMark';
import { FavoritesNavLink } from './favorites';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NAV_ITEMS, SiteNav, type NavWork } from './SiteNav';
import { SiteSearch } from './SiteSearch';
import { GoldenDustParticles } from './GoldenDustParticles';
import { LightRaysBackground } from './LightRaysBackground';

/**
 * Ethereal Golden Navigation — PERSIANA
 *
 * Three-part header (right → left in RTL):
 *   · brand + Faravahar emblem
 *   · primary navigation (centre)
 *   · search, language, theme, favourites and the mobile menu (end)
 *
 * `GlassHeader` owns scroll state; decorative layers are CSS-first and disappear
 * under `prefers-reduced-motion`. Mobile menu uses `IwanMobileMenu` (focus trap).
 */
export function SiteHeader({ locale, theme, works = [] }: { locale: Locale; theme: Theme; works?: NavWork[] }) {
  const t = useTranslations('Nav');
  const c = useTranslations('Common');
  const [open, setOpen] = useState(false);
  const prefix = locale === 'fa' ? '/fa' : '/en';
  const mobileLinks = NAV_ITEMS.map(({ key, href }) => ({
    href: href === '/' ? `${prefix}/` : `${prefix}${href}/`,
    label: t(key),
  }));

  // Close the mobile panel when the viewport grows to desktop.
  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      if (window.matchMedia('(min-width: 1024px)').matches) setOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  return (
    <GlassHeader className="site-hdr he-navpill" threshold={8}>
      <LightRaysBackground />
      <GoldenDustParticles />
      <div className="wrap in">
        <Link
          className="brand"
          href="/"
          aria-label={locale === 'fa' ? 'میراث پارسی — خانه' : 'PERSIANA — home'}
        >
          <BrandMark className="brand-mark-header" />
          <span className="brand-name" aria-hidden="true">
            {locale === 'fa' ? 'میراث پارسی' : 'PERSIANA'}
          </span>
        </Link>

        <SiteNav onNavigate={() => setOpen(false)} works={works} />

        <div className="hdr-tools">
          <SiteSearch locale={locale} />
          <LanguageSwitcher locale={locale} />
          <ThemeSwitcher locale={locale} pageTheme={theme} />
          <FavoritesNavLink locale={locale} />
          <button
            type="button"
            className="btn btn-ghost menu-btn he-menu-btn"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? c('closeMenu') : c('menu')}
            onClick={() => setOpen((v) => !v)}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} />
            </svg>
          </button>
        </div>
      </div>

      <IwanMobileMenu
        open={open}
        label={t('label')}
        closeLabel={c('closeMenu')}
        links={mobileLinks}
        onClose={() => setOpen(false)}
      />
    </GlassHeader>
  );
}
