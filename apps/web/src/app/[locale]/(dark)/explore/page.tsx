import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { CaravanRoutes } from '@/components/CaravanRoutes';
import { HeritageImageMap, type HeritagePin } from '@/components/HeritageImageMap';
import { routing } from '@/i18n/routing';
import { CARAVAN_ROUTES } from '@/lib/caravan-routes';
import { getWork, getWorks, workName } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
import { mapsResponsive } from '@/lib/responsive';
import { provinceLine } from '@/lib/taxonomy';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Explore' });
  return pageMetadata({ locale, path: '/explore/', title: t('title'), description: t('lead') });
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Explore' });
  const pins: HeritagePin[] = getWorks().flatMap((w) =>
    w.coordinates
      ? [{
          slug: w.slug,
          name: workName(w, locale),
          province: provinceLine(w.meta.province, locale),
          lng: w.coordinates[0],
          lat: w.coordinates[1],
          category: w.meta.category,
          ...(w.meta.civilization ? { era: w.meta.civilization } : {}),
        }]
      : [],
  );
  // Only the API-enabled build pulls in the live wrapper (and through it the data-source chunk);
  // the default static export keeps the server-rendered map and ships no extra client JS.
  const LiveMap = process.env.NEXT_PUBLIC_USE_API === 'true'
    ? (await import('@/components/ExploreMapLive')).ExploreMapLive
    : null;
  const caravanItems = CARAVAN_ROUTES.flatMap((route) => {
    const first = route.slugs.find((slug) => Boolean(getWork(slug)));
    if (!first) return [];
    return [{
      id: route.id,
      title: locale === 'fa' ? route.title_fa : route.title_en,
      meta: route.province_fa,
      body: locale === 'fa' ? route.summary_fa : route.title_en,
      href: `/works/${first}`,
    }];
  });
  return (
    <Container className="sec">
        <Overline>{t('overline')}</Overline>
        <h1 className="t-h1">{t('title')}</h1>
        <p className="lead">{t('lead')}</p>
        <div style={{ marginBlockStart: 'var(--space-8)' }}>
          {LiveMap
            ? <LiveMap pins={pins} label={t('mapLabel')} locale={locale} mapSources={mapsResponsive('/maps/iran-vintage.jpg')} filterable />
            : <HeritageImageMap pins={pins} label={t('mapLabel')} locale={locale} mapSources={mapsResponsive('/maps/iran-vintage.jpg')} filterable />}
        </div>
        {caravanItems.length > 0 ? (
          <section aria-labelledby="caravan-h" style={{ marginBlockStart: 'var(--space-12)' }}>
            <h2 id="caravan-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{locale === 'fa' ? 'مسیر کاروان' : 'Caravan routes'}</h2>
            <CaravanRoutes
              label={locale === 'fa' ? 'مسیرهای کاروان' : 'Caravan routes'}
              prevLabel={locale === 'fa' ? 'قبلی' : 'Previous'}
              nextLabel={locale === 'fa' ? 'بعدی' : 'Next'}
              locale={locale}
              items={caravanItems}
            />
          </section>
        ) : null}
    </Container>
  );
}
