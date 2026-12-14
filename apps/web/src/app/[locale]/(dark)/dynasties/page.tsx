import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { DynastyChart } from '@/components/royal/DynastyChart';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getEmpires, getKings } from '@/lib/royal';
import { buildLineage } from '@/lib/royal/lineage';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Lineage' });
  return pageMetadata({ locale, path: '/dynasties/', title: t('title'), description: t('lead') });
}

export default async function DynastiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Lineage' });
  const lanes = buildLineage(getKings(), getEmpires(), locale);

  return (
    <Container className="sec royal-archive">
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <FaravaharDivider />

      <DynastyChart lanes={lanes} labels={{ listLabel: t('listLabel'), note: t('note'), empty: t('empty') }} />

      <div className="royal-tl-actions">
        <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/timeline">
          {t('openTimeline')}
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
