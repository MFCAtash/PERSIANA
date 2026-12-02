// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FriezeStrip, OrnamentalDivider, PersianPattern, RosetteLoader, SectionNumber } from '../src';

afterEach(cleanup);

describe('signature elements', () => {
  it('all decorative elements are aria-hidden and tagged data-sig (page budget counts them)', () => {
    const { container } = render(<div><PersianPattern /><OrnamentalDivider /><FriezeStrip /></div>);
    const sigs = Array.from(container.querySelectorAll('[data-sig]'));
    expect(sigs.map((s) => s.getAttribute('data-sig'))).toEqual(['pattern', 'divider', 'frieze']);
    sigs.forEach((s) => expect(s.getAttribute('aria-hidden')).toBe('true'));
  });
  it('PersianPattern ids are unique across instances and use theme tokens', () => {
    const { container } = render(<div><PersianPattern /><PersianPattern points={12} /></div>);
    const ids = Array.from(container.querySelectorAll('pattern')).map((p) => p.id);
    expect(new Set(ids).size).toBe(2);
    ids.forEach((id) => expect(id).not.toContain(':'));
    expect(container.querySelector('svg')?.getAttribute('style')).toContain('--color-ornament-primary');
  });
  it('divider variants render', () => {
    (['stepped', 'rosette', 'line'] as const).forEach((v) => {
      const { container, unmount } = render(<OrnamentalDivider variant={v} />);
      expect(container.querySelector('svg')?.getAttribute('data-variant')).toBe(v);
      expect(container.querySelector('path')?.getAttribute('d')).not.toContain('NaN');
      unmount();
    });
  });
  it('RosetteLoader is a labelled status; decorative mode is hidden', () => {
    const { rerender } = render(<RosetteLoader label="در حال بارگذاری" />);
    expect(screen.getByRole('status').textContent).toBe('در حال بارگذاری');
    rerender(<RosetteLoader label="x" decorative />);
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('SectionNumber pads and localises digits', () => {
    const { rerender } = render(<SectionNumber n={3} />);
    expect(document.querySelector('.ui-secnum')?.textContent).toBe('۰۳');
    rerender(<SectionNumber n={14} locale="en" />);
    expect(document.querySelector('.ui-secnum')?.textContent).toBe('14');
    rerender(<SectionNumber n={5} decorative={false} />);
    expect(document.querySelector('.ui-secnum')?.getAttribute('aria-hidden')).toBeNull();
  });
  it('SectionNumber counted={false} is not tagged data-sig (page budget counts only the first)', () => {
    render(<SectionNumber n={2} counted={false} />);
    expect(document.querySelector('.ui-secnum')?.hasAttribute('data-sig')).toBe(false);
  });
});
