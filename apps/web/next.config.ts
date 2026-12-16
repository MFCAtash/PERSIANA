import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiEnabled = process.env.NEXT_PUBLIC_USE_API === 'true';
// Without the API the two live islands are aliased to a tiny stub, so neither they nor the API
// client enter the static bundle (an `import()` inside a dead branch still creates a client edge).
// Turbopack wants a project-relative, forward-slash path here (Windows absolute paths are rejected).
const liveStub = './src/lib/live-islands-off.ts';

/**
 * v1.0.0 is a fully static site (ADR-0001/0009): `next build` writes ./out.
 * No middleware/proxy, no image optimizer, no ISR — so it can be hosted anywhere (Cloudflare Pages, Netlify, Nginx…).
 * The root "/" redirect lives in public/index.html (+ deploy/_redirects).
 */
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@persiana/ui', '@persiana/shared-utils', '@persiana/design-tokens'],
  // Phase 8.5: native view transitions use the CSS `@view-transition` rule in
  // globals.css. Next 16.4.6 does not recognise the old experimental key, so it
  // must not be emitted as a config option (it only produced a build warning).
  // Multiple root layouts ([locale] groups) need the global 404 convention
  // (src/app/global-not-found.tsx) so unmatched URLs get a titled, styled page.
  experimental: {
    globalNotFound: true,
    // JS diet (2026-12-15): the default minChunkSize (50 KB raw) left a 5-module
    // subset of the Link graph duplicated in its own chunk on every page
    // (~3.2 KB gz wasted). Raising the merge floor folds small duplicate
    // chunks into their shared neighbours; measured across all sampled pages
    // in docs/performance-budget.md before keeping.
    turbopackChunking: { minChunkSize: 200000 },
  },
  // API islands are build-time variants: with the API off they resolve to the stub above.
  turbopack: apiEnabled
    ? {}
    : {
        resolveAlias: {
          '@/components/ExploreMapLive': liveStub,
          '@/components/WorkFactsLive': liveStub,
        },
      },
};
export default withNextIntl(config);
