import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const fa = locale === 'fa';
  return pageMetadata({
    locale,
    path: '/offline/',
    title: fa ? 'اتصال اینترنت برقرار نیست' : 'You are offline',
    description: fa ? 'صفحهٔ آفلاین محلی؛ بدون دادهٔ شخصی' : 'Local offline page; no personal data',
    indexable: false,
  });
}

export default async function Offline({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const fa = locale === 'fa';
  return (
    <Container prose className="sec">
      <Overline>PERSIANA</Overline>
      <h1 className="t-h1">{fa ? 'اتصال اینترنت برقرار نیست' : 'You are offline'}</h1>
      <p className="lead">
        {fa
          ? 'این صفحه در حافظهٔ محلی مرورگر ذخیره نشده است. پس از بازگشت اتصال، دوباره تلاش کنید؛ صفحه‌های قبلیِ دیده‌شده از cache آفلاین قابل نمایش‌اند.'
          : 'This page was not saved in local browser storage. Reconnect and try again; previously visited pages can be served from offline cache.'}
      </p>
      <div className="cta">
        <Link className="btn btn-primary" href="/">{fa ? 'خانه' : 'Home'}</Link>
      </div>
    </Container>
  );
}
