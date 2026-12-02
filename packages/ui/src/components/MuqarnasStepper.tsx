'use client';
import type { ReactNode } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';
import { useControllable } from '../hooks';

export interface MuqarnasStep {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface MuqarnasStepperProps {
  steps: MuqarnasStep[];
  /** Accessible name of the step list. */
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  locale?: 'fa' | 'en';
  className?: string;
}

/**
 * «مقرنس» — a stepped progress navigation. Not a tablist: the steps are places
 * in a process, so each is a button with aria-current="step" and no panel wiring.
 * CSS stair-notches + stagger give the muqarnas cascade without extra JS.
 */
export function MuqarnasStepper({ steps, label, value, defaultValue, onChange, locale = 'fa', className }: MuqarnasStepperProps) {
  const fallback = steps.find((s) => !s.disabled)?.id ?? '';
  const [current, setCurrent] = useControllable<string>(value, defaultValue ?? fallback, onChange);
  return (
    <ol className={cn('he-stepper', className)} aria-label={label}>
      {steps.map((step, index) => {
        const active = current === step.id;
        return (
          <li key={step.id} className="he-step" data-active={active ? 'true' : 'false'} data-disabled={step.disabled ? 'true' : 'false'}>
            <button
              type="button"
              className="he-step-btn"
              aria-current={active ? 'step' : undefined}
              disabled={step.disabled}
              onClick={() => setCurrent(step.id)}
            >
              <span className="he-step-index" aria-hidden="true">{localizeDigits(index + 1, locale)}</span>
              <span className="he-step-copy">
                <span className="he-step-label">{step.label}</span>
                {step.description ? <span className="he-step-desc">{step.description}</span> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
