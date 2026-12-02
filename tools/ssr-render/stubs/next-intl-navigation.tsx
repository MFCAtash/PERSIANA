import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { state } from './state';
type P = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string; locale?: string; children?: ReactNode };
/** Mirrors next-intl's Link with localePrefix "always": /{locale}{href}, trailing slash like the static export. */
const Link = ({ href, locale, children, ...rest }: P) => {
  const hash = href.includes('#') ? href.slice(href.indexOf('#')) : '';
  const base = href.replace(hash, '').replace(/\/$/, '');
  return <a href={`/${locale ?? state.locale}${base}/${hash}`} {...rest}>{children}</a>;
};
export const createNavigation = (_routing: unknown) => ({
  Link,
  usePathname: () => state.path,
  useRouter: () => ({ push() {}, replace() {}, back() {}, prefetch() {} }),
  redirect: (_: string) => { throw new Error('redirect'); },
  getPathname: ({ href }: { href: string }) => href,
});
