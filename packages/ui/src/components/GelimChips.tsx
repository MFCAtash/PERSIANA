'use client';
import type { ReactNode } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';
import { useControllable } from '../hooks';
import '../styles/parts/gelim-chips.css';

export interface GelimOption {
  value: string;
  label: ReactNode;
  /** Optional count badge (localized digits). */
  count?: number;
  disabled?: boolean;
}

export interface GelimChipsProps {
  options: GelimOption[];
  /** Accessible name of the filter group. */
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  locale?: 'fa' | 'en';
  className?: string;
}

/**
 * «گلیم» — filter chips with a woven texture. Single-select toggle buttons
 * (aria-pressed) so screen readers hear the state; 44px targets on touch.
 * The existing WorksBrowser filter UI stays untouched; this is an additive option.
 */
export function GelimChips({ options, label, value, defaultValue, onChange, locale = 'fa', className }: GelimChipsProps) {
  const [current, setCurrent] = useControllable<string>(value, defaultValue ?? options[0]?.value ?? '', onChange);
  return (
    <div className={cn('he-gelim', className)} role="group" aria-label={label}>
      {options.map((option) => {
        const active = current === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className="he-gelim-btn"
            aria-pressed={active}
            disabled={option.disabled}
            onClick={() => setCurrent(option.value)}
          >
            <span className="he-gelim-label">{option.label}</span>
            {typeof option.count === 'number' ? (
              <span className="he-gelim-count" aria-hidden="true">{localizeDigits(option.count, locale)}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
