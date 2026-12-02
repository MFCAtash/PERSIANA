'use client';
import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

/**
 * Scroll reveal (roadmap phase 6 "Arch Reveal"). Server HTML is fully visible; after hydration the element is marked "pending"
 * only if it is below the fold, then "in" when it enters the viewport. CSS applies motion only for prefers-reduced-motion: no-preference,
 * so with reduced motion or without JS nothing is hidden. `arch` = clip-path arch shape instead of fade-up.
 * Never wrap the LCP/hero image.
 */
export function Reveal({ as: Tag = 'div', arch = false, className, children }: { as?: ElementType; arch?: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const attr = arch ? 'data-reveal-arch' : 'data-reveal';
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (el.getBoundingClientRect().top < window.innerHeight) { el.setAttribute(attr, 'in'); return; }
    el.setAttribute(attr, 'pending');
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { el.setAttribute(attr, 'in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [attr]);
  return <Tag ref={ref} className={className}>{children}</Tag>;
}
