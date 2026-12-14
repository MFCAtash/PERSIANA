import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { PosterMaker, type PosterMakerLabels } from '@persiana/ui/components/PosterMaker';
import { StaticPage } from '@/components/StaticPage';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'About' });
  return pageMetadata({ locale, path: '/about/', title: t('title'), description: t('lead') });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const labels: PosterMakerLabels = locale === 'fa'
    ? { heading: 'کتیبهساز و پوسترساز', name: 'نام شما', nameHint: 'برای کتیبهٔ شخصی', motif: 'نقش', motifLapis: 'قالی لاجورد', motifCinnabar: 'قالی شنگرف', download: 'دریافت SVG', print: 'چاپ پوستر' }
    : { heading: 'Inscription & poster maker', name: 'Your name', nameHint: 'For a personal inscription', motif: 'Motif', motifLapis: 'Lapis carpet', motifCinnabar: 'Cinnabar carpet', download: 'Download SVG', print: 'Print poster' };
  return (
    <StaticPage locale={locale} path="/about/" ns="About" draft>
      <PosterMaker titleText={locale === 'fa' ? 'میراث پارسی' : 'Persian Heritage'} verseText="بنی آدم اعضای یک پیکرند" labels={labels} />
    </StaticPage>
  );
}
