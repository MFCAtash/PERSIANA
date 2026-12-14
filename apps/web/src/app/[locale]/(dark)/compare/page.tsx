import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { RoyalCompare, type CompareLabels } from '@/components/royal/RoyalCompare';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getEmpires, getKings } from '@/lib/royal';
import { buildCompare } from '@/lib/royal/compare';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Compare' });
  return pageMetadata({ locale, path: '/compare/', title: t('title'), description: t('lead') });
}

export default async function ComparePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Compare' });
  const data = buildCompare(getKings(), getEmpires(), locale);
  const labels: CompareLabels = {
    kindLabel: t('kindLabel'),
    kindKings: t('kindKings'),
    kindEmpires: t('kindEmpires'),
    selectA: t('selectA'),
    selectB: t('selectB'),
    swap: t('swap'),
    factsTitle: t('factsTitle'),
    factLabel: t('factLabel'),
    openPage: t('openPage'),
    copyLink: t('copyLink'),
    copied: t('copied'),
    copyFailed: t('copyFailed'),
    empty: t('empty'),
  };

  return (
    <Container className="sec royal-archive">
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <FaravaharDivider />

      {/* No Suspense fallback: RoyalCompare server-renders its default selection and syncs
          any shared-link selection after mount, so first paint already has the final layout. */}
      <RoyalCompare data={data} labels={labels} />

      <div className="royal-tl-actions">
        <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/kings">
          {t('openKings')}
        </Link>
        <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/empires">
          {t('openEmpires')}
        </Link>
        <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/timeline">
          {t('openTimeline')}
        </Link>
      </div>
    </Container>
  );
}
