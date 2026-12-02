'use client';
import { useEffect, useState } from 'react';

export interface TocEntry { id: string; label: string }

/**
 * Table of contents for a work page. ≥ 1024 px: sticky column that highlights the section being read (IntersectionObserver).
 * < 1024 px: the same links in a collapsible "On this page" block (the Phase 3 ToC was hidden on phones).
 * Without JS both still work as plain anchor links.
 */
export function ScrollSpyToc({ items, label, mobileLabel }: { items: TocEntry[]; label: string; mobileLabel: string }) {
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: '-96px 0px -60% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  if (items.length === 0) return null;
  const links = (onNavigate?: () => void) => items.map((i) => (
    <a key={i.id} href={`#${i.id}`} className={active === i.id ? 'on' : undefined} aria-current={active === i.id ? 'location' : undefined} onClick={onNavigate}>{i.label}</a>
  ));
  return (
    <>
      <nav className="toc" aria-label={label}>{links()}</nav>
      <details className="ui-toc-m" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>{mobileLabel}</summary>
        <nav aria-label={label}>{links(() => setOpen(false))}</nav>
      </details>
    </>
  );
}
