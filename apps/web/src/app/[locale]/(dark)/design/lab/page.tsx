import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { isLocale, type Locale } from '@persiana/shared-utils';
import { Container, Section } from '@persiana/ui/components/primitives';
import { FeatureLab } from '@/components/FeatureLab';
import { SHOWCASE_CANDIDATES } from '@/lib/stories/showcase';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: '/design/lab/',
    title: locale === 'fa' ? 'آزمایشگاه فیچر' : 'Feature Lab',
    description: locale === 'fa' ? 'همهٔ فیچرها و ایده‌ها به‌صورت زنده' : 'Every feature and idea, live',
  });
}

export default async function FeatureLabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const seenCategory = new Set<string>();
  const images = SHOWCASE_CANDIDATES.filter((image) => {
    if (image.category === 'shushtar') return false;
    if (seenCategory.has(image.category)) return false;
    seenCategory.add(image.category);
    return true;
  })
    .slice(0, 8)
    .map((image) => ({
      id: image.id,
      src: image.src,
      thumb: image.thumb,
      title: image.title[locale as Locale],
      category: image.category,
    }));

  return (
    <Section className="sec">
      <Container>
        <h1 className="t-h1">{locale === 'fa' ? 'آزمایشگاه فیچر' : 'Feature Lab'}</h1>
        <FeatureLab locale={locale} images={images} />
      </Container>
    </Section>
  );
}
