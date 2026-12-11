'use client';

import { useEffect, useRef, useState } from 'react';
import { localizeDigits, type Locale } from '@persiana/shared-utils';

/**
 * StatCard — soft count-up when the number is below the fold, tabular numerals.
 *
 * The server renders the final value, so there is no hydration mismatch and no
 * flash for reduced-motion visitors. A number that is already on screen at
 * mount is never animated (it would look like a correction); only numbers that
 * enter later count up. The layout never changes: tabular numerals keep the
 * width stable.
 */
export function StatCard({ value, label, note, locale = 'fa' }: { value: number; label: string; note?: string; locale?: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const raf0 = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf0);
    }
    if (el.getBoundingClientRect().top < window.innerHeight) {
      const raf0 = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf0);
    }

    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        const duration = 1100;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setShown(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    const raf0 = requestAnimationFrame(() => setShown(0));
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(raf0);
    };
  }, [value]);

  return (
    <div className="ds-stat" ref={ref}>
      <span className="ds-stat-num" dir={locale === 'fa' ? 'rtl' : 'ltr'}>{localizeDigits(shown, locale)}</span>
      <span className="ds-stat-label">{label}</span>
      {note ? <span className="ds-stat-note">{note}</span> : null}
    </div>
  );
}
