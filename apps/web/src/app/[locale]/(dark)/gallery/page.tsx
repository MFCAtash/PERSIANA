import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Divider, Overline } from '@persiana/ui/components/primitives';
import { GalleryGrid } from '@/components/GalleryGrid';
import { ResponsiveImage } from '@/components/ResponsiveImage';
import { routing } from '@/i18n/routing';
import { getWorks, imageCredit, workName } from '@/lib/content';
import { galleryRefs, lightboxItem, lightboxLabels } from '@/lib/gallery';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Gallery' });
  return pageMetadata({ locale, path: '/gallery/', title: t('title'), description: t('lead') });
}

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const [t, lb] = await Promise.all([getTranslations({ locale, namespace: 'Gallery' }), getTranslations({ locale, namespace: 'Lightbox' })]);
  const entries = galleryRefs(getWorks()).map((r) => ({
    id: r.id,
    workSlug: r.work.slug,
    workName: workName(r.work, locale),
    thumb: <ResponsiveImage work={r.work} image={r.image} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />,
    lightbox: lightboxItem(r, locale),
    credit: imageCredit(r.image, locale),
  }));
  return (
    <Container className="sec">
        <Overline>{t('overline')}</Overline>
        <h1 className="t-h1">{t('title')}</h1>
        <p className="lead">{t('lead')}</p>
        <Divider theme="dark" name="dividers/divider-stepped.svg" />
        <GalleryGrid entries={entries} labels={lightboxLabels((k) => lb(k))} locale={locale} withFilter />
        <p className="note">{t('licenceNote')}</p>
    </Container>
  );
}
