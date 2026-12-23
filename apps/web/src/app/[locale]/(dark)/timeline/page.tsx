import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { RoyalTimeline, type TimelineEmpire } from '@/components/royal/RoyalTimeline';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { coverOf, empireName, empireSpan, getEmpires, getKings, kingName, kingReign } from '@/lib/royal';
import { parseYearRangeFa } from '@/lib/royal/years';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Timeline' });
  return pageMetadata({ locale, path: '/timeline/', title: t('title'), description: t('lead') });
}

export default async function TimelinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Timeline' });

  const kings = getKings();
  const empires: TimelineEmpire[] = getEmpires().flatMap((empire) => {
    const range = parseYearRangeFa(empire.meta.span_fa);
    if (!range) return [];
    return [
      {
        slug: empire.slug,
        name: empireName(empire, locale),
        href: `/empires/${empire.slug}`,
        era: locale === 'fa' ? empire.meta.era_fa : empire.meta.era_en,
        meta: empireSpan(empire, locale),
        start: range.start,
        end: range.end,
        cover: coverOf(empire.meta),
        kings: kings
          .filter((king) => king.meta.empire === empire.slug)
          .flatMap((king) => {
            const reign = parseYearRangeFa(king.meta.reign_fa);
            if (!reign) return [];
            return [
              {
                slug: king.slug,
                name: kingName(king, locale),
                href: `/kings/${king.slug}`,
                era: locale === 'fa' ? king.meta.era_fa : king.meta.era_en,
                meta: kingReign(king, locale),
                start: reign.start,
                end: reign.end,
                cover: coverOf(king.meta),
              },
            ];
          }),
      },
    ];
  });

  const eras: { value: string; label: string }[] = [];
  for (const empire of empires) {
    if (!eras.some((e) => e.value === empire.era)) eras.push({ value: empire.era, label: empire.era });
  }

  return (
    <Container className="sec royal-archive">
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <FaravaharDivider />

      <RoyalTimeline
        empires={empires}
        eras={eras}
        locale={locale}
        labels={{
          filterLabel: t('filterLabel'),
          filterEmpireLabel: t('filterEmpireLabel'),
          allEras: t('allEras'),
          allEmpires: t('allEmpires'),
          overviewLabel: t('overviewLabel'),
          ribbonHint: t('ribbonHint'),
          summary: t.raw('summary'),
          clearFilters: t('clearFilters'),
          legendEmpire: t('legendEmpire'),
          legendKing: t('legendKing'),
          axisNote: t('axisNote'),
          empty: t('emptyFilter'),
          kingCount: t('kingCount'),
          prevDynasty: t('prevDynasty'),
          nextDynasty: t('nextDynasty'),
          goToDynasty: t('goToDynasty'),
        }}
      />

      <div className="royal-tl-actions">
        <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/dynasties">
          {t('openLineage')}
        </Link>
        <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/kings">
          {t('openKings')}
        </Link>
        <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/empires">
          {t('openEmpires')}
        </Link>
      </div>
    </Container>
  );
}
