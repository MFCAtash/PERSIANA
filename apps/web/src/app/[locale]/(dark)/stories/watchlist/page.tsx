import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { WatchlistGrid } from '@/components/stories/Library';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Stories' });
  return pageMetadata({ locale, path: '/stories/watchlist/', title: t('watchlistTitle'), description: t('watchlistLead'), indexable: false });
}

export default async function WatchlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });

  return (
    <div className="st-library-page">
      <Container>
        <nav className="st-breadcrumb" aria-label={t('breadcrumbLabel')}>
          <Link href="/stories">{t('title')}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t('watchlist')}</span>
        </nav>
        <header className="st-library-head">
          <Overline>{t('library')}</Overline>
          <h1 className="st-page-title">{t('watchlistTitle')}</h1>
          <p className="lead">{t('watchlistLead')}</p>
          <div className="st-masthead-actions">
            <Link className="st-btn st-btn-line" href="/stories/history">{t('goHistory')}</Link>
            <Link className="st-btn st-btn-line" href="/stories">{t('browseStories')}</Link>
          </div>
        </header>
        <WatchlistGrid locale={locale} />
      </Container>
    </div>
  );
}
