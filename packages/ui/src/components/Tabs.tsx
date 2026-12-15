'use client';
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/ui-tabs.css';
import { getDir, useControllable } from '../hooks';

export interface TabItem { id: string; label: ReactNode; panel: ReactNode; disabled?: boolean }
export interface TabsProps {
  items: TabItem[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  className?: string;
}

/** WAI-ARIA tabs with automatic activation. Arrow keys follow the reading direction (←/→ swap in RTL). Home/End supported. */
export function Tabs({ items, label, value, defaultValue, onValueChange, className }: TabsProps) {
  const uid = useId();
  const firstEnabled = items.find((i) => !i.disabled)?.id ?? '';
  const [current, setCurrent] = useControllable<string>(value, defaultValue ?? firstEnabled, onValueChange);
  const listRef = useRef<HTMLDivElement>(null);
  const enabled = items.filter((i) => !i.disabled);
  const tabId = (id: string) => `${uid}-t-${id}`;
  const panelId = (id: string) => `${uid}-p-${id}`;

  function move(to: string) {
    setCurrent(to);
    Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-tab]') ?? []).find((el) => el.dataset.tab === to)?.focus();
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = enabled.findIndex((t) => t.id === current);
    if (i < 0 || enabled.length === 0) return;
    const rtl = getDir(listRef.current) === 'rtl';
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    let target: TabItem | undefined;
    if (e.key === next) target = enabled[(i + 1) % enabled.length];
    else if (e.key === prev) target = enabled[(i - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') target = enabled[0];
    else if (e.key === 'End') target = enabled[enabled.length - 1];
    if (target) { e.preventDefault(); move(target.id); }
  }

  return (
    <div className={cn('ui-tabs', className)}>
      <div ref={listRef} role="tablist" aria-label={label} className="ui-tablist" onKeyDown={onKeyDown}>
        {items.map((t) => (
          <button key={t.id} type="button" role="tab" data-tab={t.id} id={tabId(t.id)} aria-controls={panelId(t.id)} aria-selected={t.id === current}
            tabIndex={t.id === current ? 0 : -1} disabled={t.disabled} className="ui-tab" onClick={() => setCurrent(t.id)}>{t.label}</button>
        ))}
      </div>
      {items.map((t) => (
        <div key={t.id} role="tabpanel" id={panelId(t.id)} aria-labelledby={tabId(t.id)} hidden={t.id !== current} tabIndex={0} className="ui-tabpanel">{t.id === current ? t.panel : null}</div>
      ))}
    </div>
  );
}
