import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Section } from '@persiana/ui/components/primitives';
import { IdeasLab } from '@/components/IdeasLab';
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
    path: '/design/ideas/',
    title: locale === 'fa' ? 'آزمایشگاه ایده‌ها' : 'Ideas Lab',
    description:
      locale === 'fa'
        ? 'کاتالوگ بصری ایده‌های فرانت‌اند، تایپوگرافی، منو، اسکرول، نمایشگر تصویر و نور'
        : 'A visual catalogue of frontend, typography, navigation, scroll, showcase and lighting ideas',
  });
}

export default async function IdeasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return (
    <Section className="sec">
      <Container>
        <IdeasLab locale={locale} />
      </Container>
    </Section>
  );
}