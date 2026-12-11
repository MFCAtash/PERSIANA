'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ReadingProgress } from './ds/Extras';
import { ReadingComfort } from './ReadingComfort';

/**
 * GlobalEffects — app-wide: gold scroll progress + keyboard shortcuts.
 * Keyboard: "/" focus search · "g h" home · "g d" design · "?" hint.
 * Never steals keys while typing; respects reduced motion; no dependency.
 */
export function GlobalEffects() {
  const awaitingG = useRef(false);
  const router = useRouter();

  useEffect(() => {
    let timer: number | undefined;

    const onKey = (event: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const tag = el?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable;
      if (typing) return;

      if (event.key === '/') {
        const search = document.querySelector('[data-search] input, input[name="q"], input[type="search"]') as HTMLInputElement | null;
        if (search) {
          event.preventDefault();
          search.focus();
        }
        return;
      }

      if (event.key === 'g' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        awaitingG.current = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => (awaitingG.current = false), 800);
        return;
      }

      if (awaitingG.current) {
        const locale = window.location.pathname.split('/').filter(Boolean)[0] || 'fa';
        if (event.key === 'h') {
          event.preventDefault();
          router.push(`/${locale}/`);
        } else if (event.key === 'd') {
          event.preventDefault();
          router.push(`/${locale}/design/`);
        }
        awaitingG.current = false;
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [router]);

  return (
    <>
      <ReadingProgress />
      <ReadingComfort />
    </>
  );
}
