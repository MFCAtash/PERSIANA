'use client';
import { useEffect, useId, useState } from 'react';
import { cn } from '@persiana/shared-utils';
import { getDir } from '../hooks';

/* ------------------------------------------------------------ TimelineScrubber */
export interface ScrubberItem { id: string; label: string }

export function TimelineScrubber({ items, label, className }: { items: ScrubberItem[]; label: string; className?: string }) {
  const [active, setActive] = useState(0);
  const uid = useId();
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const nodes = items.map((item) => document.getElementById(item.id)).filter((n): n is HTMLElement => Boolean(n));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(Math.max(0, items.findIndex((item) => item.id === visible.target.id)));
    }, { rootMargin: '-20% 0px -60% 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [items]);

  const go = (id: string) => {
    const node = document.getElementById(id);
    if (!node) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <nav className={cn('he-scrubber', className)} aria-label={label}>
      {items.map((item, i) => (
        <button
          key={item.id}
          id={`${uid}-${item.id}`}
          type="button"
          aria-label={item.label}
          aria-controls={item.id}
          aria-current={i === active ? 'true' : undefined}
          onClick={() => go(item.id)}
        />
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ PwaRegister */
/** Registers a local, privacy-first service worker. No prompt, no tracking. */
export function PwaRegister({ enabled = true }: { enabled?: boolean }) {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!enabled) {
      navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
        .catch(() => undefined);
      if (typeof caches !== 'undefined') {
        caches.keys()
          .then((keys) => Promise.all(keys.filter((key) => key.startsWith('persiana-')).map((key) => caches.delete(key))))
          .catch(() => undefined);
      }
      return;
    }
    const register = () => navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, [enabled]);
  return null;
}
