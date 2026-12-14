import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { StaticPage } from '@/components/StaticPage';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';
import { buttonClass } from '@persiana/ui/components/primitives';
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Contact' });
  return pageMetadata({ locale, path: '/contact/', title: t('title'), description: t('lead') });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Contact' });
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const href = email ? `mailto:${email}?subject=${encodeURIComponent(t('mailSubject'))}` : null;
  return (
    <StaticPage locale={locale} path="/contact/" ns="Contact" draft>
      {href ? (
        <p><a className={buttonClass({ variant: 'primary' })} href={href}>{t('write')}</a></p>
      ) : (
        <p className="note">{t('noEmail')}</p>
      )}
    </StaticPage>
  );
}
