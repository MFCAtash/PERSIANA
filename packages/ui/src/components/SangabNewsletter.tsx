'use client';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/sangab-newsletter.css';

export interface SangabNewsletterProps {
  heading: ReactNode;
  note?: ReactNode;
  emailLabel: string;
  placeholder?: string;
  submitLabel: string;
  successMessage?: string;
  /** Optional real endpoint; when set, the browser posts natively. */
  action?: string;
  method?: 'post' | 'get';
  onSubmit?: (email: string) => boolean | void;
  className?: string;
}

/**
 * «سنگاب» — newsletter signup around a stone basin: water ripple on press,
 * one field, a real label and a polite status line. No tracking, no third party.
 * With `action` it is a normal HTML form; without it, it only reports locally.
 */
export function SangabNewsletter({
  heading,
  note,
  emailLabel,
  placeholder,
  submitLabel,
  successMessage = 'ثبت شد. سپاس.',
  action,
  method = 'post',
  onSubmit,
  className,
}: SangabNewsletterProps) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const handle = (event: FormEvent<HTMLFormElement>) => {
    if (action) return;
    event.preventDefault();
    if (!email) return;
    const ok = onSubmit?.(email);
    if (ok === false) return;
    setDone(true);
  };

  return (
    <section className={cn('he-sangab', className)} aria-labelledby={`${id}-h`}>
      <h2 className="he-sangab-title" id={`${id}-h`}>{heading}</h2>
      {note ? <p className="he-sangab-note">{note}</p> : null}
      <form className="he-sangab-form" action={action} method={action ? method : undefined} onSubmit={handle}>
        <label className="ui-vh" htmlFor={`${id}-email`}>{emailLabel}</label>
        <input
          id={`${id}-email`}
          className="he-sangab-input"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder={placeholder}
          value={email}
          onChange={(event) => { setEmail(event.target.value); setDone(false); }}
        />
        <button type="submit" className="he-sangab-btn btn btn-primary">{submitLabel}</button>
      </form>
      <p className="he-sangab-status" role="status">{done ? successMessage : ''}</p>
    </section>
  );
}
