import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { FaAmiriPreload } from '@/components/FaAmiriPreload';
import { KingCard } from '@/components/royal/KingCard';
import { RoyalBrowser } from '@/components/royal/RoyalBrowser';
import { RoyalRail } from '@/components/royal/RoyalRail';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getKings, kingDynasty, kingName, kingReign } from '@/lib/royal';
import { parseYearRangeFa } from '@/lib/royal/years';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Kings' });
  return pageMetadata({ locale, path: '/kings/', title: t('title'), description: t('lead') });
}

export default async function KingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Kings' });
  const tt = await getTranslations({ locale, namespace: 'Timeline' });
  const kings = getKings();
  const draftLabel = t('draft');

  const dynastyOrder: string[] = [];
  const eraOrder: string[] = [];
  for (const k of kings) {
    const d = kingDynasty(k, locale);
    if (!dynastyOrder.includes(d)) dynastyOrder.push(d);
    const era = locale === 'fa' ? k.meta.era_fa : k.meta.era_en;
    if (!eraOrder.includes(era)) eraOrder.push(era);
  }

  const entries = kings.map((king) => {
    const name = kingName(king, locale);
    const dynasty = kingDynasty(king, locale);
    const summary = locale === 'fa' ? king.meta.summary_fa : king.meta.summary_en ?? king.meta.summary_fa;
    return {
      slug: king.slug,
      name,
      facet: dynasty,
      era: locale === 'fa' ? king.meta.era_fa : king.meta.era_en,
      meta: kingReign(king, locale),
      haystack: [name, dynasty, kingReign(king, locale), king.meta.title_fa ?? '', summary].join(' '),
      // numeric sort key from the owner's Persian date text; null when it has no digits
      startYear: parseYearRangeFa(king.meta.reign_fa)?.start ?? null,
      card: <KingCard key={king.slug} king={king} locale={locale} draftLabel={draftLabel} />,
    };
  });

  return (
    <Container className="sec royal-archive kings-archive">
      {locale === 'fa' ? <FaAmiriPreload /> : null}
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <FaravaharDivider />

      <section aria-labelledby="royal-rail-h" className="royal-rail-section">
        <h2 id="royal-rail-h" className="t-h3">{t('timelineTitle')}</h2>
        <p className="cap">{t('timelineNote')}</p>
        <RoyalRail
          label={t('timelineTitle')}
          items={kings.map((k) => ({
            id: k.slug,
            href: `/kings/${k.slug}`,
            label: kingReign(k, locale),
            title: kingName(k, locale),
            meta: kingDynasty(k, locale),
          }))}
        />
        <p className="royal-tl-actions">
          <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/timeline">
            {tt('openTimeline')}
          </Link>
          <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/compare?kind=kings">
            {t('compare')}
          </Link>
        </p>
      </section>

      <RoyalBrowser
        entries={entries}
        facets={dynastyOrder.map((d) => ({ value: d, label: d }))}
        eras={eraOrder.map((e) => ({ value: e, label: e }))}
        locale={locale}
        labels={{
          searchLabel: t('searchLabel'),
          searchPlaceholder: t('searchPlaceholder'),
          allFacets: t('allDynasties'),
          allEras: t('allEras'),
          facetLabel: t('dynasty'),
          eraLabel: t('era'),
          sortLabel: t('sortLabel'),
          sortArchive: t('sortArchive'),
          sortChronology: t('sortChronology'),
          sortRecent: t('sortRecent'),
          sortName: t('sortName'),
          count: t.raw('count'),
          noResults: t('noResults'),
          clear: locale === 'fa' ? 'پاک‌کردن' : 'Clear',
        }}
      />
      <section aria-labelledby="royal-sources-h" className="royal-sources">
        <h2 id="royal-sources-h" className="t-h3">{t('sourcesTitle')}</h2>
        <p className="cap">{t('sourcesIntro')}</p>
        <ul className="royal-sources-list" role="list">
          {(t.raw('sourcesItems') as string[]).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </Container>
  );
}
