import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Divider, Overline } from '@persiana/ui/components/primitives';
import { FavoritesList, type FavoriteEntry } from '@/components/favorites';
import { EmpireCard } from '@/components/royal/EmpireCard';
import { KingCard } from '@/components/royal/KingCard';
import { WorkCard } from '@/components/WorkCard';
import { routing } from '@/i18n/routing';
import { getWorks } from '@/lib/content';
import { favoriteId } from '@/lib/favorites';
import { getEmpires, getKings } from '@/lib/royal';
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
  const [t, tk, te] = await Promise.all([
    getTranslations({ locale, namespace: 'Favorites' }),
    getTranslations({ locale, namespace: 'Kings' }),
    getTranslations({ locale, namespace: 'Empires' }),
  ]);
  const entries: FavoriteEntry[] = [
    ...getWorks().map((w) => ({ id: favoriteId('work', w.slug), kind: 'work' as const, card: <WorkCard key={w.slug} work={w} locale={locale} /> })),
    ...getKings().map((k) => ({ id: favoriteId('king', k.slug), kind: 'king' as const, card: <KingCard key={k.slug} king={k} locale={locale} draftLabel={tk('draft')} /> })),
    ...getEmpires().map((e) => ({ id: favoriteId('empire', e.slug), kind: 'empire' as const, card: <EmpireCard key={e.slug} empire={e} locale={locale} draftLabel={te('draft')} /> })),
  ];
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
