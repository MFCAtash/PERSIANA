'use client';
import { useEffect, useRef, useState } from 'react';
import { localizeDigits, type Locale } from '@persiana/shared-utils';

/**
 * Reading progress + reading star. Decorative; updates a CSS variable, never re-renders
 * for the bar itself. When `minutes` is passed (journal articles), an in-flow meta line
 * shows the reading time and the integer percentage read; it updates only when the
 * percentage changes. The bar stays fixed at the top wherever the component is placed.
 */
export function ReadingProgress({
  minutes,
  locale,
  minuteLabel,
  progressTemplate,
}: {
  minutes?: number;
  locale?: Locale;
  minuteLabel?: string;
  progressTemplate?: string;
} = {}) {
  const bar = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(0);
  const trackPercent = minutes !== undefined && minutes > 0;
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.current?.style.setProperty('--progress', String(ratio));
        if (!trackPercent) return;
        const next = Math.round(ratio * 100);
        if (next !== last) {
          last = next;
          setPercent(next);
        }
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [trackPercent]);
  const meta = minutes !== undefined && minutes > 0 && locale && minuteLabel && progressTemplate;
  return (
    <>
      <div ref={bar} className="ui-progress" aria-hidden="true">
        <span />
        <i className="reading-star" aria-hidden="true" />
      </div>
      {meta ? (
        <p className="reading-meta cap">
          <span>{minuteLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>{progressTemplate.replace('{percent}', localizeDigits(String(percent), locale))}</span>
        </p>
      ) : null}
    </>
  );
}
