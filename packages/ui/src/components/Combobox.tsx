'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn, normalizeFa } from '@persiana/shared-utils';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Secondary line rendered in the list (not searched unless in `keywords`). */
  description?: string;
  /** Extra text to match against (plain text only). */
  keywords?: string;
  disabled?: boolean;
  /** Optional leading adornment. */
  icon?: ReactNode;
}

export interface ComboboxProps {
  /** Accessible name. */
  label: string;
  /** Selected `value`, or `''` for none. */
  value: string;
  /** Called with the chosen option's `value`. */
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  /** Shown in the list when no option matches. */
  emptyLabel?: string;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  id?: string;
  name?: string;
  /** Required on the input. */
  required?: boolean;
  className?: string;
  /** `matchFa`-style normalized matching is always applied; set `filter={false}` to search remotely. */
  filter?: boolean;
}

function match(text: string, query: string): boolean {
  return normalizeFa(text).includes(normalizeFa(query));
}

/**
 * Combobox — single-select filterable list (ARIA combobox + listbox) with full
 * keyboard support: ↓/↑ move, Home/End jump, Enter selects, Escape closes,
 * type-ahead filtering is Persian-normalized (`normalizeFa`, `toEnDigits`).
 * Distinct from `Select` (no filtering) and `CommandPalette` (global app
 * navigation). No third-party dependency.
 */
export function Combobox({
  label,
  value,
  onChange,
  options,
  placeholder,
  emptyLabel = 'نتیجه‌ای یافت نشد',
  hint,
  error,
  disabled,
  id,
  name,
  required,
  className,
  filter = true,
}: ComboboxProps) {
  const auto = useId();
  const fid = id ?? auto;
  const listId = `${fid}-list`;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  const selected = options.find((o) => o.value === value);
  const [query, setQuery] = useState(selected?.label ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the input in step when `value` changes externally or a label resolves.
  useEffect(() => {
    if (!open) setQuery(selected?.label ?? '');
  }, [selected?.label, value, open]);

  const filtered = useMemo(() => {
    if (!filter || !query.trim() || (selected && query === selected.label)) return options;
    const q = query.trim();
    return options.filter((o) => match(o.label, q) || (o.keywords ? match(o.keywords, q) : false) || (o.description ? match(o.description, q) : false));
  }, [options, query, filter, selected]);

  const activeId = open && active >= 0 && filtered[active] ? `${listId}-opt-${active}` : undefined;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) { setOpen(false); setQuery(selected?.label ?? ''); }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, selected?.label]);

  // Scroll the active option into view without moving page scroll otherwise.
  useEffect(() => {
    if (!open || active < 0) return;
    document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open, listId]);

  const choose = (o: ComboboxOption | undefined) => {
    if (!o || o.disabled) return;
    onChange(o.value);
    setQuery(o.label);
    setOpen(false);
    setActive(-1);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(0); return; }
      let next = active + 1;
      while (next < filtered.length && filtered[next]?.disabled) next += 1;
      setActive(Math.min(filtered.length - 1, Math.max(0, next)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(filtered.length - 1); return; }
      let next = active - 1;
      while (next >= 0 && filtered[next]?.disabled) next -= 1;
      setActive(Math.max(0, next));
    } else if (e.key === 'Home' && open) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && open) { e.preventDefault(); setActive(filtered.length - 1); }
    else if (e.key === 'Enter') {
      if (open && active >= 0) { e.preventDefault(); choose(filtered[active]); }
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); setOpen(false); setQuery(selected?.label ?? ''); setActive(-1); }
    } else if (e.key === 'Tab') { setOpen(false); setQuery(selected?.label ?? ''); }
  };

  return (
    <div className={cn('ui-field', 'ui-combobox', className)} ref={rootRef}>
      <label className="ui-label" htmlFor={fid}>{label}{required ? <span className="ui-req" aria-hidden="true"> *</span> : null}</label>
      <div className="ui-combobox-field" data-open={open ? 'true' : 'false'}>
        <input
          id={fid}
          ref={inputRef}
          name={name}
          type="text"
          className="ui-control"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
          onClick={() => setOpen(true)}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        <span className="ui-combobox-chev" aria-hidden="true">
          <svg viewBox="0 0 12 12" width="12" height="12" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </span>
      </div>
      {/* hidden field carries the selected value for plain forms */}
      {name ? <input type="hidden" name={`${name}-value`} value={value} /> : null}
      <ul className="ui-combobox-list" id={listId} role="listbox" aria-label={label} hidden={!open}>
        {filtered.length === 0 ? (
          <li className="ui-combobox-empty" role="presentation">{emptyLabel}</li>
        ) : (
          filtered.map((o, i) => (
            <li key={o.value} role="presentation">
              <div
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled || undefined}
                data-active={i === active ? 'true' : 'false'}
                className="ui-combobox-option"
                onMouseEnter={() => !o.disabled && setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
              >
                {o.icon ? <span aria-hidden="true">{o.icon}</span> : null}
                <span className="ui-combobox-option-label">{o.label}</span>
                {o.description ? <span className="ui-combobox-option-desc">{o.description}</span> : null}
              </div>
            </li>
          ))
        )}
      </ul>
      {hint ? <p className="ui-hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-error" id={errId}>{error}</p> : null}
    </div>
  );
}
