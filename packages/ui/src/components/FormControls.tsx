'use client';

import { useEffect, useId, useRef, type ChangeEvent, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

/* --------------------------------------------------------------- Checkbox */
export interface CheckboxProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'onChange' | 'checked' | 'defaultChecked'> {
  /** Visible label. */
  label: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  /** Fired with the new checked state. */
  onCheckedChange?: (checked: boolean) => void;
  /** Visual mixed state (e.g. partial selection); sets `indeterminate`. */
  indeterminate?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

/** Checkbox — native checkbox with label, hint, error, `indeterminate`, keyboard + SR built in. */
export function Checkbox({ label, checked, defaultChecked, onCheckedChange, indeterminate = false, hint, error, wrapperClassName, id, className, disabled, ...rest }: CheckboxProps) {
  const auto = useId();
  const fid = id ?? auto;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate; }, [indeterminate]);
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className={cn('ui-field', 'ui-checkbox', error ? 'has-error' : undefined, wrapperClassName)}>
      <label className="ui-check-row" htmlFor={fid}>
        <input
          id={fid}
          ref={ref}
          type="checkbox"
          className={cn('ui-checkbox-input', className)}
          checked={checked}
          defaultChecked={checked === undefined ? defaultChecked : undefined}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-checked={indeterminate ? 'mixed' : undefined}
          aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onCheckedChange?.(e.target.checked)}
          {...rest}
        />
        <span className="ui-check-label">{label}</span>
      </label>
      {hint ? <p className="ui-hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-error" id={errId}>{error}</p> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- Switch */
export interface SwitchProps {
  /** Visible label. */
  label: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  id?: string;
  name?: string;
  wrapperClassName?: string;
  className?: string;
}

/** Switch — binary on/off with `role="switch"` + `aria-checked`, keyboard (Space/Enter) via native checkbox. */
export function Switch({ label, checked, onCheckedChange, hint, error, disabled, id, name, wrapperClassName, className }: SwitchProps) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className={cn('ui-field', 'ui-switch', error ? 'has-error' : undefined, wrapperClassName)}>
      <label className="ui-check-row" htmlFor={fid}>
        <input
          id={fid}
          name={name}
          type="checkbox"
          role="switch"
          className={cn('ui-switch-input', className)}
          checked={checked}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-checked={checked}
          aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => onCheckedChange(e.target.checked)}
        />
        <span className="ui-switch-track" aria-hidden="true"><span className="ui-switch-thumb" /></span>
        <span className="ui-check-label">{label}</span>
      </label>
      {hint ? <p className="ui-hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-error" id={errId}>{error}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------------- Radio */
export interface RadioProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'name' | 'checked' | 'onChange' | 'value'> {
  label: ReactNode;
  value: string;
  /** `name` groups radios; also accepts `checked`/`onChange` for standalone use. */
  name?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  hint?: ReactNode;
}

/** Radio — native radio; prefer `RadioGroup` for a named set. */
export function Radio({ label, value, name, checked, onCheckedChange, onChange, hint, id, className, ...rest }: RadioProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="ui-field ui-radio">
      <label className="ui-check-row" htmlFor={fid}>
        <input
          id={fid}
          type="radio"
          name={name}
          value={value}
          checked={checked}
          className={cn('ui-radio-input', className)}
          onChange={(e) => { onChange?.(e); onCheckedChange?.(e.target.checked); }}
          {...rest}
        />
        <span className="ui-check-label">{label}</span>
      </label>
      {hint ? <p className="ui-hint">{hint}</p> : null}
    </div>
  );
}

export interface RadioGroupOption { value: string; label: ReactNode; hint?: ReactNode; disabled?: boolean }

export interface RadioGroupProps {
  /** Group name + accessible name (rendered as `<legend>`). */
  label: ReactNode;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: RadioGroupOption[];
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

/** RadioGroup — `<fieldset>` + `<legend>`, shared `name`, arrow-key + Space navigation from native radios. */
export function RadioGroup({ label, name, value, onValueChange, options, hint, error, disabled, required, orientation = 'vertical', className }: RadioGroupProps) {
  const auto = useId();
  const groupName = name ?? auto;
  const hintId = hint ? `${groupName}-hint` : undefined;
  const errId = error ? `${groupName}-err` : undefined;
  return (
    <fieldset className={cn('ui-field', 'ui-radio-group', `ui-radio-group--${orientation}`, error ? 'has-error' : undefined, className)} disabled={disabled} aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}>
      <legend className="ui-label">{label}{required ? <span className="ui-req" aria-hidden="true"> *</span> : null}</legend>
      <div className="ui-radio-options">
        {options.map((o, i) => {
          const oid = `${groupName}-${i}`;
          return (
            <div key={o.value} className="ui-radio-option">
              <input id={oid} type="radio" name={groupName} value={o.value} checked={value === o.value} disabled={o.disabled} required={required && value === ''} onChange={() => onValueChange(o.value)} />
              <label htmlFor={oid} className="ui-check-label">{o.label}</label>
              {o.hint ? <p className="ui-hint">{o.hint}</p> : null}
            </div>
          );
        })}
      </div>
      {hint ? <p className="ui-hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-error" id={errId}>{error}</p> : null}
    </fieldset>
  );
}

/* -------------------------------------------------------------- Progress */
export interface ProgressProps {
  /** Accessible name. */
  label: string;
  /** Current value; omit (or pass `indeterminate`) for an indeterminate bar. */
  value?: number;
  /** Maximum; default 100. */
  max?: number;
  /** Indeterminate (working) state. */
  indeterminate?: boolean;
  /** Human-readable `aria-valuetext`, e.g. «۴ از ۸». */
  valueText?: string;
  /** Render a numeric readout beside the bar. */
  showValue?: boolean;
  /** Formatter for the readout; defaults to `value/max`. */
  formatValue?: (value: number, max: number) => string;
  className?: string;
}

/** Progress — native `<progress>` + label; `indeterminate` when `value` is unknown. */
export function Progress({ label, value, max = 100, indeterminate = false, valueText, showValue, formatValue, className }: ProgressProps) {
  const id = useId();
  const known = !indeterminate && typeof value === 'number' && Number.isFinite(value);
  const clamped = known ? Math.min(max, Math.max(0, value as number)) : undefined;
  return (
    <div className={cn('ui-field', 'ui-progress-field', className)}>
      <label className="ui-label" htmlFor={id}>{label}</label>
      <div className="ui-progress-row">
        <progress
          id={id}
          className="ui-progress-el"
          {...(known ? { value: clamped } : {})}
          max={max}
          aria-label={label}
          {...(valueText ? { 'aria-valuetext': valueText } : {})}
        />
        {showValue && known ? <span className="ui-progress-readout">{formatValue ? formatValue(clamped ?? 0, max) : `${clamped}/${max}`}</span> : null}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Range */
export interface RangeProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'> {
  label: ReactNode;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** `aria-valuetext` and readout formatting; receives the numeric value. */
  formatValue?: (value: number) => string;
  /** Show a numeric readout beside the slider. */
  showValue?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

/** Range — native slider with label, `aria-valuetext`, hint/error, keyboard + touch from the platform. */
export function Range({ label, value, onValueChange, min = 0, max = 100, step = 1, formatValue, showValue, hint, error, wrapperClassName, id, className, disabled, ...rest }: RangeProps) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  const text = formatValue ? formatValue(value) : undefined;
  return (
    <div className={cn('ui-field', 'ui-range', error ? 'has-error' : undefined, wrapperClassName)}>
      <label className="ui-label" htmlFor={fid}>{label}</label>
      <div className="ui-range-row">
        <input
          id={fid}
          type="range"
          className={cn('ui-range-input', className)}
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-valuetext={text}
          aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => onValueChange(Number(e.target.value))}
          {...rest}
        />
        {showValue ? <output className="ui-range-readout" htmlFor={fid}>{formatValue ? formatValue(value) : String(value)}</output> : null}
      </div>
      {hint ? <p className="ui-hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-error" id={errId}>{error}</p> : null}
    </div>
  );
}
