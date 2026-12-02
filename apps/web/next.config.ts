import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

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
};
export default withNextIntl(config);
