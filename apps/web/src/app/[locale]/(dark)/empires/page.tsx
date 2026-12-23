import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { FaAmiriPreload } from '@/components/FaAmiriPreload';
import { EmpireCard } from '@/components/royal/EmpireCard';
import { RoyalBrowser } from '@/components/royal/RoyalBrowser';
import { RoyalRail } from '@/components/royal/RoyalRail';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { empireName, empireSpan, empireType, getEmpires } from '@/lib/royal';
import { parseYearRangeFa } from '@/lib/royal/years';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Empires' });
  return pageMetadata({ locale, path: '/empires/', title: t('title'), description: t('lead') });
}

export default async function EmpiresPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Empires' });
  const tt = await getTranslations({ locale, namespace: 'Timeline' });
  const empires = getEmpires();
  const draftLabel = t('draft');

  const typeOrder: string[] = [];
  const eraOrder: string[] = [];
  for (const e of empires) {
    const type = empireType(e, locale);
    if (!typeOrder.includes(type)) typeOrder.push(type);
    const era = locale === 'fa' ? e.meta.era_fa : e.meta.era_en;
    if (!eraOrder.includes(era)) eraOrder.push(era);
  }

  const entries = empires.map((empire) => {
    const name = empireName(empire, locale);
    const type = empireType(empire, locale);
    const summary = locale === 'fa' ? empire.meta.summary_fa : empire.meta.summary_en ?? empire.meta.summary_fa;
    const founder = locale === 'fa' ? empire.meta.founder_fa : empire.meta.founder_en ?? empire.meta.founder_fa;
    return {
      slug: empire.slug,
      name,
      facet: type,
      era: locale === 'fa' ? empire.meta.era_fa : empire.meta.era_en,
      meta: empireSpan(empire, locale),
      haystack: [name, type, founder, empireSpan(empire, locale), summary].join(' '),
      // numeric sort key from the owner's Persian date text; null when it has no digits
      startYear: parseYearRangeFa(empire.meta.span_fa)?.start ?? null,
      card: <EmpireCard key={empire.slug} empire={empire} locale={locale} draftLabel={draftLabel} />,
    };
  });

  return (
    <Container className="sec royal-archive empires-archive">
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
          items={empires.map((e) => ({
            id: e.slug,
            href: `/empires/${e.slug}`,
            label: empireSpan(e, locale),
            title: empireName(e, locale),
            meta: empireType(e, locale),
          }))}
        />
        <p className="royal-tl-actions">
          <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/timeline">
            {tt('openTimeline')}
          </Link>
          <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/compare?kind=empires">
            {t('compare')}
          </Link>
        </p>
      </section>

      <RoyalBrowser
        entries={entries}
        facets={typeOrder.map((v) => ({ value: v, label: v }))}
        eras={eraOrder.map((v) => ({ value: v, label: v }))}
        locale={locale}
        labels={{
          searchLabel: t('searchLabel'),
          searchPlaceholder: t('searchPlaceholder'),
          allFacets: t('allTypes'),
          allEras: t('allEras'),
          facetLabel: t('type'),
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
    </Container>
  );
}
