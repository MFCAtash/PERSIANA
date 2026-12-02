'use client';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface BazaarSuggestion {
  id: string;
  label: ReactNode;
  href: string;
  meta?: ReactNode;
  /** Plain text used for local filtering (never rendered). */
  keywords?: string;
}

export interface BazaarSearchProps {
  /** Accessible name of the search landmark. */
  label: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  suggestions?: BazaarSuggestion[];
  emptyLabel?: string;
  submitLabel?: string;
  clearLabel?: string;
  className?: string;
}

/**
 * «بازار / تیمچه» — a search field with a roofed arcade of suggestions.
 * Filtering is local (no request, no tracking); a real search page can pass its
 * own suggestions or ignore this component entirely.
 */
export function BazaarSearch({
  label,
  placeholder,
  value,
  defaultValue,
  onChange,
  suggestions = [],
  emptyLabel = 'نتیجه‌ای پیدا نشد',
  submitLabel = 'جست‌وجو',
  clearLabel = 'پاک کردن جست‌وجو',
  className,
}: BazaarSearchProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue ?? '');
  const query = value ?? inner;
  const set = (next: string) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const q = query.trim().toLowerCase();
  const results = q ? suggestions.filter((s) => `${s.keywords ?? ''} ${typeof s.label === 'string' ? s.label : ''} ${s.meta ?? ''}`.toLowerCase().includes(q)) : [];

  return (
    <div className={cn('he-bazaar', className)} role="search" aria-label={label}>
      <form className="he-bazaar-form" onSubmit={(event) => event.preventDefault()}>
        <label className="ui-vh" htmlFor={`${id}-q`}>{label}</label>
        <div className="he-bazaar-field">
          <span className="he-bazaar-icon" aria-hidden="true">⌕</span>
          <input
            id={`${id}-q`}
            className="he-bazaar-input"
            type="search"
            name="q"
            autoComplete="off"
            placeholder={placeholder}
            value={query}
            onChange={(event) => set(event.target.value)}
          />
          {query ? (
            <button type="button" className="he-bazaar-clear" onClick={() => set('')} aria-label={clearLabel}>×</button>
          ) : null}
          <button type="submit" className="he-bazaar-submit btn btn-secondary">{submitLabel}</button>
        </div>
      </form>
      {q ? (
        results.length ? (
          <ul className="he-bazaar-results" aria-label={label}>
            {results.map((item) => (
              <li key={item.id} className="he-bazaar-result">
                <a href={item.href} className="he-bazaar-link">
                  <span className="he-bazaar-label">{item.label}</span>
                  {item.meta ? <span className="he-bazaar-meta">{item.meta}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="he-bazaar-empty">{emptyLabel}</p>
        )
      ) : null}
    </div>
  );
}
