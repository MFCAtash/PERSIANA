'use client';
import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@persiana/shared-utils';
import { useModal } from '../hooks';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closeLabel: string;
  /** Close when the scrim is clicked (default true). */
  closeOnScrim?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

/** Modal dialog: role=dialog + aria-modal, focus trap, Escape, scrim click, focus restore, scroll lock. Rendered in a portal under <body> (inherits data-theme/dir from <html>). */
export function Dialog({ open, onClose, title, description, children, footer, closeLabel, closeOnScrim = true, initialFocusRef, className }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  useModal(ref, open, onClose, initialFocusRef);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div className="ui-scrim" onMouseDown={(e) => { if (closeOnScrim && e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`} aria-describedby={description ? `${uid}-d` : undefined} tabIndex={-1} className={cn('ui-dialog', className)}>
        <div className="ui-dialog-head">
          <h2 id={`${uid}-t`} className="ui-dialog-title">{title}</h2>
          <button type="button" className="ui-iconbtn" aria-label={closeLabel} onClick={onClose}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
          </button>
        </div>
        {description ? <p id={`${uid}-d`} className="ui-dialog-desc">{description}</p> : null}
        {children ? <div className="ui-dialog-body">{children}</div> : null}
        {footer ? <div className="ui-dialog-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
