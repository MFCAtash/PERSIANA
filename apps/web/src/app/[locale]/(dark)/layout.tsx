import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import '@persiana/design-tokens/tokens.css';
import '@persiana/ui/styles.css';
import '@persiana/ui/components.css';
import '@persiana/design-tokens/maqams.css';
import '@persiana/design-tokens/theme-families.css';
import '@persiana/ui/haft-eghlim.css';
import '@persiana/ui/light.css';
import '@persiana/ui/motion.css';
import '../../globals.css';
// NOTE: stories.css is NOT imported here any more. Its `.st-*` rules are used only
// under /stories/* (plus the legacy /video/ stub, which imports it itself), so it
// lives in the stories segment layout instead of taxing every dark-group page
// (~10.7 KB gz on home/listings that never render a `.st-*` class).
import { LocaleShell } from '@/components/LocaleShell';
import { GlobalEffects } from '@/components/GlobalEffects';
import { routing } from '@/i18n/routing';
import { robotsFor, SITE_URL } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('siteName'), template: `%s — ${t('siteName')}` },
    description: t('description'),
    robots: robotsFor(false),
    openGraph: { siteName: t('siteName'), images: [{ url: `/og/og-${locale}.png`, width: 1200, height: 630 }] },
  };
}

/** Root layout of the "dark" route group: <html data-theme="dark"> is rendered by LocaleShell (ADR-0003, ADR-0010). */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <LocaleShell locale={locale} theme="dark">
      {children}
        <GlobalEffects />
    </LocaleShell>
  );
}
