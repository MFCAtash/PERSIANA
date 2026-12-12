'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@persiana/shared-utils';
import { Link, usePathname } from '@/i18n/navigation';

export const NAV_ITEMS = [
  { key: 'home', href: '/' },
  { key: 'works', href: '/works' },
  { key: 'kings', href: '/kings' },
  { key: 'empires', href: '/empires' },
  { key: 'explore', href: '/explore' },
  { key: 'gallery', href: '/gallery' },
  { key: 'stories', href: '/stories' },
  { key: 'journal', href: '/journal' },
] as const;

export interface NavWork {
  slug: string;
  name: string;
  image?: string;
}

/**
 * Primary navigation. The desktop list and the mobile panel share the same
 * items, so a route can never be reachable on one breakpoint and missing on the
 * other. The current page is marked with `aria-current="page"` and the golden
 * trace; the mobile panel is closed by its parent on navigation.
 */
export function SiteNav({
  mobile = false,
  onNavigate,
  works = [],
}: {
  mobile?: boolean;
  onNavigate?: () => void;
  works?: NavWork[];
}) {
  const t = useTranslations('Nav');
  const pathname = usePathname();
  const current = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const links = NAV_ITEMS.map(({ key, href }) => {
    const isCurrent = current(href);
    const link = (
      <Link
        key={key}
        className={cn('he-nav-link', isCurrent && 'is-current')}
        href={href}
        aria-current={isCurrent ? 'page' : undefined}
        onClick={onNavigate}
      >
        <span>{t(key)}</span>
      </Link>
    );

    if (key !== 'works' || mobile || works.length === 0) return link;

    return (
      <div key={key} className="he-nav-group">
        {link}
        <div className="he-mega-pop" role="group" aria-label={t('works')}>
          <ul className="he-mega-grid" role="list">
            {works.map((work) => (
              <li key={work.slug}>
                <Link className="he-mega-card" href={`/works/${work.slug}`} onClick={onNavigate}>
                  <span className="he-mega-media">
                    {work.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={work.image} alt="" loading="lazy" decoding="async" width={4} height={5} />
                    ) : (
                      <span className="he-mega-arch" />
                    )}
                  </span>
                  <span className="he-mega-title">{work.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  });

  return (
    <nav
      className={cn('site-nav', mobile && 'he-mobile-nav-list')}
      aria-label={t('label')}
    >
      {links}
    </nav>
  );
}
