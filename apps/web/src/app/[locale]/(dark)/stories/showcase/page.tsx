import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { DesignLab } from '@/components/stories/DesignLab';
import { VariantBoot } from '@/components/stories/VariantBoot';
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
  return pageMetadata({ locale, path: '/stories/showcase/', title: t('labTitle'), description: t('labLead'), indexable: false });
}

export default async function ShowcasePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });

  return (
    <div className="st-lab-page">
      <VariantBoot />
      <Container>
        <nav className="st-breadcrumb" aria-label={t('breadcrumbLabel')}>
          <Link href="/stories">{t('title')}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t('designLab')}</span>
        </nav>
        <header className="st-library-head">
          <Overline>{t('designLab')}</Overline>
          <h1 className="st-page-title">{t('labTitle')}</h1>
          <p className="lead">{t('labLead')}</p>
        </header>
        <DesignLab locale={locale} />
      </Container>
    </div>
  );
}
