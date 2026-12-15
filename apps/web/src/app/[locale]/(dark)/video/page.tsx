import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { LegacyVideoRedirect } from '@/components/stories/LegacyVideoRedirect';
import { pageMetadata } from '@/lib/seo';
// This legacy stub renders `.st-library-page` / `.st-page-title`; stories.css
// moved to the stories segment layout in the CSS diet, so import it here.
import '../../../stories.css';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Stories' });
  return pageMetadata({ locale, path: '/video/', title: t('title'), description: t('lead'), indexable: false });
}

export default async function VideoLegacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });

  return (
    <div className="st-library-page">
      <Container>
        <Overline>{t('overline')}</Overline>
        <h1 className="st-page-title">{t('title')}</h1>
        <LegacyVideoRedirect />
      </Container>
    </div>
  );
}
