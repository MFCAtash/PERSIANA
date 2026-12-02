// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge, Breadcrumb, buttonClass, Divider, FactsBox, Toc } from '../src';

describe('ui primitives', () => {
  it('buttonClass composes variant and size', () => {
    expect(buttonClass()).toBe('btn btn-primary');
    expect(buttonClass({ variant: 'ghost', size: 'lg' })).toBe('btn btn-ghost btn-lg');
  });
  it('Badge renders tone class', () => {
    render(<Badge tone="warning">x</Badge>);
    expect(screen.getByText('x').className).toContain('badge-warning');
  });
  it('Breadcrumb marks the current page', () => {
    render(<Breadcrumb label="مسیر" items={[{ label: 'خانه', href: '/fa/' }, { label: 'تخت جمشید' }]} />);
    expect(screen.getByText('تخت جمشید').getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('navigation', { name: 'مسیر' })).toBeTruthy();
  });
  it('FactsBox lists terms and definitions', () => {
    render(<FactsBox title="اطلاعات" facts={[{ label: 'استان', value: 'فارس' }]} />);
    expect(screen.getByText('استان').tagName).toBe('DT');
    expect(screen.getByText('فارس').tagName).toBe('DD');
  });
  it('Toc renders nothing when empty and links when not', () => {
    const { container, rerender } = render(<Toc label="فهرست" items={[]} />);
    expect(container.firstChild).toBeNull();
    rerender(<Toc label="فهرست" items={[{ id: 'a', label: 'الف' }]} />);
    expect(screen.getByText('الف').getAttribute('href')).toBe('#a');
  });
  it('Divider is decorative (empty alt) and themed', () => {
    const { container } = render(<Divider theme="dark" />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('src')).toContain('/ornaments/dark/');
  });
});
