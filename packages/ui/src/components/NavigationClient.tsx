'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn, normalizeFa } from '@persiana/shared-utils';
import { useModal } from '../hooks';
import { safeHref } from '../lib/safeUrl';

/* ---------------------------------------------------------------- GlassHeader */
/** Enhances an existing header: transparent at the top, thin glass bar after scroll. */
export function GlassHeader({ children, className, threshold = 24 }: { children: ReactNode; className?: string; threshold?: number }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > threshold);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [threshold]);
  return <header className={cn('he-glass-header', className)} data-scrolled={scrolled ? 'true' : 'false'}>{children}</header>;
}

/* ------------------------------------------------------------- IwanMobileMenu */
export interface MobileLink { href: string; label: ReactNode }

export function IwanMobileMenu({ open, links, label, closeLabel, onClose, className }: {
  open: boolean; links: MobileLink[]; label: string; closeLabel: string; onClose: () => void; className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useModal(panel, open, onClose);

  if (!open) return null;
  return (
    <div
      ref={panel}
      id="mobile-nav"
      className={cn('he-iwan-menu', className)}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
    >
      <button type="button" className="he-iwan-menu-close" onClick={onClose} aria-label={closeLabel}>×</button>
      <div className="he-iwan-menu-arch" aria-hidden="true" />
      <nav aria-label={label}>
        <ul>
          {links.map((link, i) => (
            <li key={link.href} style={{ '--he-step-delay': `${i * 60}ms` } as React.CSSProperties}>
              <a href={safeHref(link.href)} onClick={onClose}>{link.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/* -------------------------------------------------------------- CommandPalette */
export interface CommandGroup { heading: string; items: { id: string; label: string; href: string; meta?: string }[] }

function matchFa(text: string, query: string): boolean {
  return normalizeFa(text).includes(normalizeFa(query));
}

export function CommandPalette({ open, groups, label, placeholder, emptyLabel, onClose, onOpen, onNavigate, className }: {
  open: boolean;
  groups: CommandGroup[];
  label: string;
  placeholder: string;
  emptyLabel: string;
  onClose: () => void;
  onOpen?: () => void;
  onNavigate?: (href: string) => void;
  className?: string;
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const onOpenRef = useRef(onOpen);
  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);
  useModal(panel, open, onClose, input);

  useEffect(() => { if (open) { setQuery(''); setActive(0); } }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!open && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const results = query.trim()
    ? groups
      .map((group) => ({ ...group, items: group.items.filter((item) => matchFa(item.label, query) || matchFa(item.meta ?? '', query)) }))
      .filter((group) => group.items.length > 0)
    : groups;
  const flat = results.flatMap((group) => group.items);
  const listId = 'he-command-list';
  const activeItem = flat[active];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(flat.length - 1, i + 1)); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
      const item = flat[active];
      if (event.key === 'Enter' && item) {
        event.preventDefault();
        const href = safeHref(item.href);
        onNavigate?.(href);
        if (!onNavigate) window.location.assign(href);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, flat, active, onNavigate]);

  if (!open) return null;
  let index = -1;
  return (
    <div ref={panel} className={cn('he-command', className)} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      <div className="he-command-panel">
        <label className="ui-vh" htmlFor="he-command-input">{label}</label>
        <input
          id="he-command-input"
          ref={input}
          className="he-command-input"
          type="search"
          value={query}
          placeholder={placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        />
        <div id={listId} className="he-command-results" role="listbox" aria-live="polite">
          {flat.length === 0 ? <p className="he-command-empty">{emptyLabel}</p> : null}
          {results.map((group) => (
            <section key={group.heading} className="he-command-group" role="group" aria-label={group.heading}>
              <h2>{group.heading}</h2>
              <ul>
                {group.items.map((item) => {
                  index += 1;
                  const i = index;
                  return (
                    <li key={item.id} role="presentation">
                      <a
                        id={`${listId}-${item.id}`}
                        href={safeHref(item.href)}
                        className="he-command-link"
                        role="option"
                        aria-selected={i === active}
                        data-active={i === active ? 'true' : 'false'}
                        onMouseEnter={() => setActive(i)}
                        onClick={(e) => {
                          e.preventDefault();
                          const href = safeHref(item.href);
                          onNavigate?.(href);
                          if (!onNavigate) window.location.assign(href);
                        }}
                      >
                        <span>{item.label}</span>
                        {item.meta ? <span className="he-command-meta">{item.meta}</span> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
