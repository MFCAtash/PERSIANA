import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { dirOf, type Locale } from '@persiana/shared-utils';
import { defaultMaqamForTheme, type MaqamName } from '@persiana/ui/components/Maqam';
import { PwaRegister } from '@persiana/ui/components/ScrollExperience';
import { SeasonalMaqam } from '@persiana/ui/components/SeasonalMaqam';
import { SkipLink } from '@persiana/ui/components/SkipLink';
import type { Theme } from '@persiana/ui/components/primitives';
import { getWorks, heroImage, workName } from '@/lib/content';
import { getManifestEntry } from '@/lib/media-manifest';
import { pictureData, responsiveFromEntry } from '@/lib/media';
import { EarlyScripts } from './EarlyScripts';
import { MswBoot } from './MswBoot';
import { PageTransition } from './PageTransition';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export const CLIENT_NAMESPACES = ['Nav', 'Common', 'Works', 'Explore', 'Favorites', 'Gallery', 'Lightbox', 'Search', 'Video', 'Stories', 'NotFound', 'ErrorPage', 'Compare'] as const;

/**
 * The <html> element for one page: lang, dir and the page's FIXED theme (ADR-0003) are rendered on the server,
 * so there is no flash and no client-side theme switching. Each route group (dark / editorial) is its own root layout.
 * `maqam` is the Haft-Eghlim lighting temperature; it never changes the theme, only re-points colour tokens.
 */
export type ThemeFamilyMode = 'cinematic' | 'editorial';

export async function LocaleShell({ locale, theme, maqam, mode, children }: { locale: Locale; theme: Theme; maqam?: MaqamName; mode?: ThemeFamilyMode; children: ReactNode }) {
  setRequestLocale(locale);
  const [messages, t] = await Promise.all([getMessages(), getTranslations({ locale, namespace: 'Common' })]);
  // Namespaces used by client components. (Phase 3 passed only Nav+Common, so WorksBrowser/ExploreMap would have hit MISSING_MESSAGE at runtime.)
  const clientMessages = Object.fromEntries(CLIENT_NAMESPACES.map((ns) => [ns, (messages as Record<string, unknown>)[ns]]));
  const navWorks = getWorks().map((work) => {
    const image = heroImage(work);
    if (!image) return { slug: work.slug, name: workName(work, locale), image: undefined, responsive: undefined };
    // The mega-menu thumbnails render at ~120 px (240/360 device px at DPR 2-3).
    // Keep only the 240/480 candidates so the serialised navigation payload and
    // the eventual hover fetch stay tiny instead of naming the full JPEG ladder.
    const entry = getManifestEntry(work.slug, image.file_name);
    const p = pictureData(entry, `/media/${work.slug}`);
    return {
      slug: work.slug,
      name: workName(work, locale),
      image: p.fallback,
      responsive: responsiveFromEntry(entry, `/media/${work.slug}`, 480),
    };
  });
  const initialMaqam = maqam ?? defaultMaqamForTheme(theme);
  const initialMode = mode ?? (theme === 'dark' ? 'cinematic' : 'editorial');
  // Restore a visitor's saved family before first paint; the server already renders the defaults.
  // A saved EXPLICIT choice also marks <html data-maqam-scope="user">, which tells the maqam layer
  // (maqams.css §4) that one family wins over every section-level maqam across the whole project.
  const themeBoot = `try{var t=localStorage.getItem('persiana-theme');var p=t?JSON.parse(t):{};var m=p.maqam||${JSON.stringify(initialMaqam)};var d=p.mode||${JSON.stringify(initialMode)};var el=document.documentElement;el.setAttribute('data-maqam',m);el.setAttribute('data-mode',d);if(p.maqam){el.setAttribute('data-maqam-scope','user')}else{el.removeAttribute('data-maqam-scope')}}catch(e){var el2=document.documentElement;el2.setAttribute('data-maqam',${JSON.stringify(initialMaqam)});el2.setAttribute('data-mode',${JSON.stringify(initialMode)});el2.removeAttribute('data-maqam-scope')}`;
  const storyBoot = `try{var s=JSON.parse(localStorage.getItem('persiana.story.variant')||'{}');document.documentElement.setAttribute('data-story-hero',s.hero||'a');document.documentElement.setAttribute('data-story-card',s.card||'a');document.documentElement.setAttribute('data-story-layout',s.layout||'a')}catch(e){document.documentElement.setAttribute('data-story-hero','a');document.documentElement.setAttribute('data-story-card','a');document.documentElement.setAttribute('data-story-layout','a')}`;
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      data-theme={theme}
      data-maqam={initialMaqam}
      data-mode={initialMode}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      {/* The root layout returns <html> itself, so it owns <head>; the Next rules against a manual
          <head>/<link rel="stylesheet"> are Pages-Router heuristics and do not apply to this static export. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        {/* fonts.css (~3KB of @font-face rules after the TTF fallbacks left the src lists) loads
            render-blocking: it defines the faces before first paint. The primary text faces are
            preloaded so they arrive inside the display block window. Gulzar/Lateef/Amiri use
            font-display: optional — a late swap was reflowing Persian mobile pages (0.25+ CLS on
            /gallery/ and /explore/); with the preload it normally lands before first paint and on
            very slow cold visits the fallback stays put instead of shifting the page. Amiri/Lateef
            also carry an Arabic unicode-range so arrows/dingbats never fetch 100KB of Naskh.
            The fa preload is Gulzar alone (132KB of the 175KB font budget in perf-budget); Lateef
            stays optional. En preloads both variable text faces. nastaliq.css mirrors the same
            Gulzar face and keeps the non-blocking media swap. */}
        {/* eslint-disable-next-line @next/next/no-css-tags -- deliberately a static, render-blocking font stylesheet, not a JS import */}
        <link rel="stylesheet" href="/fonts/fonts.css" suppressHydrationWarning />
        {/* eslint-disable-next-line @next/next/no-css-tags -- media-swap variant of the poetry face, see above */}
        <link rel="stylesheet" href="/fonts/nastaliq.css" media="print" suppressHydrationWarning />
        {locale === 'fa' ? (
          <link rel="preload" href="/fonts/web/Gulzar-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        ) : (
          <>
            <link rel="preload" href="/fonts/web/EBGaramond-VF.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
            <link rel="preload" href="/fonts/web/CormorantGaramond-VF.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          </>
        )}
        {/* Pre-hydration scripts (theme, story variant, font swap, interaction buffers) are injected
            server-side via a client component so React never re-renders a <script> on client navigation. */}
        <EarlyScripts themeBoot={themeBoot} storyBoot={storyBoot} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body>
        <SeasonalMaqam />
        {/* In dev, no service worker: unregister any stale worker/cache from earlier runs. */}
        <PwaRegister enabled={process.env.NODE_ENV === 'production'} />
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <MswBoot />
          <SkipLink target="#main" label={t('skip')} />
          <SiteHeader locale={locale} theme={theme} works={navWorks} />
          <main id="main"><PageTransition>{children}</PageTransition></main>
          <SiteFooter locale={locale} theme={theme} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
