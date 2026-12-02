import { defineRouting } from 'next-intl/routing';
import { DEFAULT_LOCALE, LOCALES } from '@persiana/shared-utils';

/** /fa/... (RTL, default) and /en/... (LTR). Prefix is always present: no middleware is needed for a static export. */
export const routing = defineRouting({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'always',
});
