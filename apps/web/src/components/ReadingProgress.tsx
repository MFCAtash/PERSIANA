'use client';
import { useEffect, useRef } from 'react';

/** Reading progress + reading star. Decorative; updates a CSS variable, never re-renders. */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        bar.current?.style.setProperty('--progress', String(max > 0 ? Math.min(1, el.scrollTop / max) : 0));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return (
    <div ref={bar} className="ui-progress" aria-hidden="true">
      <span />
      <i className="reading-star" aria-hidden="true" />
    </div>
  );
}
