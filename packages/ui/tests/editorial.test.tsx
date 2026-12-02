// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Accordion, AccordionItem, Cite, PullQuote } from '../src';

describe('Cite', () => {
  it('links to the matching source anchor with the number shown', () => {
    render(<Cite n={2} display="۲" label="منبع ۲" />);
    const a = screen.getByRole('link', { name: 'منبع ۲' });
    expect(a.getAttribute('href')).toBe('#src-2');
    expect(a.textContent).toBe('[۲]');
  });
  it('has a usable default name and shows the plain number', () => {
    render(<Cite n={1} />);
    const a = screen.getByRole('link', { name: 'source 1' });
    expect(a.textContent).toBe('[1]');
  });
  it.each([0, -1, 1.5, Number.NaN])('rejects n=%s so a dead link cannot ship', (n) => {
    expect(() => render(<Cite n={n} />)).toThrow(/positive integer/);
  });
});

describe('PullQuote', () => {
  it('renders a figure with a blockquote and an optional caption', () => {
    const { container, rerender } = render(<PullQuote>متن</PullQuote>);
    expect(container.querySelector('figure > blockquote')?.textContent).toBe('متن');
    expect(container.querySelector('figcaption')).toBeNull();
    rerender(<PullQuote cite="منبع">متن</PullQuote>);
    expect(container.querySelector('figcaption')?.textContent).toBe('منبع');
  });
});

describe('Accordion', () => {
  it('uses native details/summary and honours open', () => {
    const { container } = render(
      <Accordion>
        <AccordionItem title="یک" open>الف</AccordionItem>
        <AccordionItem title="دو" name="g">ب</AccordionItem>
      </Accordion>,
    );
    const items = container.querySelectorAll('details');
    expect(items).toHaveLength(2);
    expect(items[0]?.open).toBe(true);
    expect(items[1]?.open).toBe(false);
    expect(screen.getByText('یک').tagName).toBe('SUMMARY');
  });
});
