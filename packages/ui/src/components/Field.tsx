import { useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

interface ShellProps { id: string; label: ReactNode; hint?: ReactNode; error?: ReactNode; required?: boolean; className?: string; children: ReactNode }
function Shell({ id, label, hint, error, required, className, children }: ShellProps) {
  return (
    <div className={cn('ui-field', error ? 'has-error' : undefined, className)}>
      <label className="ui-label" htmlFor={id}>{label}{required ? <span className="ui-req" aria-hidden="true"> *</span> : null}</label>
      {children}
      {hint ? <p className="ui-hint" id={`${id}-hint`}>{hint}</p> : null}
      {error ? <p className="ui-error" id={`${id}-err`}>{error}</p> : null}
    </div>
  );
}
const describedBy = (id: string, hint: unknown, error: unknown): string | undefined => [hint ? `${id}-hint` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
/** Email / URL / phone / number are always left-to-right even on an RTL page. */
const LTR_TYPES = new Set(['email', 'url', 'tel', 'number']);

interface Common { label: ReactNode; hint?: ReactNode; error?: ReactNode; wrapperClassName?: string }

export function Input({ label, hint, error, wrapperClassName, id, required, className, type = 'text', ...rest }: Common & ComponentPropsWithoutRef<'input'>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <input id={fid} type={type} className={cn('ui-control', className)} required={required} aria-required={required || undefined} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error)} dir={LTR_TYPES.has(type) ? 'ltr' : rest.dir} {...rest} />
    </Shell>
  );
}

export function Textarea({ label, hint, error, wrapperClassName, id, required, className, rows = 4, ...rest }: Common & ComponentPropsWithoutRef<'textarea'>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <textarea id={fid} rows={rows} className={cn('ui-control', className)} required={required} aria-required={required || undefined} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error)} {...rest} />
    </Shell>
  );
}

export interface SelectOption { value: string; label: string; disabled?: boolean }
export function Select({ label, hint, error, wrapperClassName, id, required, className, options, placeholder, ...rest }: Common & Omit<ComponentPropsWithoutRef<'select'>, 'children'> & { options: SelectOption[]; placeholder?: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <span className="ui-select">
        <select id={fid} className={cn('ui-control', className)} required={required} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, hint, error)} {...rest}>
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
        </select>
        <svg className="ui-select-chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </span>
    </Shell>
  );
}
