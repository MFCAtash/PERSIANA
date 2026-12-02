import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Divider, Overline } from '@persiana/ui';
import { FavoritesList } from '@/components/favorites';
import { WorkCard } from '@/components/WorkCard';
import { routing } from '@/i18n/routing';
import { getWorks } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Favorites' });
  // personal page: never indexed, even after the release gate
  return pageMetadata({ locale, path: '/favorites/', title: t('title'), description: t('lead') });
}

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Favorites' });
  const entries = getWorks().map((w) => ({ slug: w.slug, card: <WorkCard key={w.slug} work={w} locale={locale} /> }));
  return (
    <Container className="sec">
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <Divider theme="dark" name="dividers/divider-stepped.svg" />
      <FavoritesList entries={entries} locale={locale} />
    </Container>
  );
}
