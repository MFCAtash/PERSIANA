'use client';
import { useState, type ReactNode } from 'react';
import { usePathname } from '@/i18n/navigation';

/**
 * Short fade/slide-in on client-side navigations only (the first paint is never animated: it would delay LCP).
 * CSS applies the animation only for prefers-reduced-motion: no-preference.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [first] = useState(pathname);
  return <div key={pathname} className={pathname === first ? undefined : 'ui-page-enter'}>{children}</div>;
}
