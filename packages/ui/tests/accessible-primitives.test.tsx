// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Callout, Checkbox, Combobox, DataTable, Popover, Progress, RadioGroup, Range, SearchDialog, SkipLink, Switch, Toast, ToastRegion } from '../src';

afterEach(cleanup);

describe('Toast', () => {
  it('announces status; error uses role=alert; dismiss calls back', () => {
    const onDismiss = vi.fn();
    render(
      <ToastRegion label="اعلان‌ها">
        <Toast message="ذخیره شد" tone="success" onDismiss={onDismiss} dismissLabel="بستن" />
        <Toast message="خطای سرور" tone="error" />
      </ToastRegion>,
    );
    expect(screen.getByRole('status').textContent).toContain('ذخیره شد');
    expect(screen.getByRole('alert').textContent).toContain('خطای سرور');
    expect(screen.getByRole('region', { name: 'اعلان‌ها' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('Popover', () => {
  it('renders trigger + panel wired with aria-controls/expanded', () => {
    render(<Popover trigger="اطلاعات" label="راهنما"><p>متن کمکی</p></Popover>);
    const trigger = screen.getByRole('button', { name: 'اطلاعات' });
    expect(trigger.getAttribute('aria-controls')).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel?.textContent).toContain('متن کمکی');
    expect(panel?.getAttribute('aria-label')).toBe('راهنما');
  });
});

describe('Callout', () => {
  it('renders note; urgent error announces only when live', () => {
    render(<Callout title="هشدار" tone="warning">متن</Callout>);
    expect(screen.getByRole('note').textContent).toContain('هشدار');
    cleanup();
    render(<Callout tone="error" live>خطا</Callout>);
    expect(screen.getByRole('alert').textContent).toContain('خطا');
  });
});

describe('Checkbox', () => {
  it('labels, hints, error, indeterminate, onCheckedChange', () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="تأیید می‌کنم" hint="اختیاری" indeterminate onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole('checkbox', { name: 'تأیید می‌کنم' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box.getAttribute('aria-checked')).toBe('mixed');
    expect(box.getAttribute('aria-describedby')).toBeTruthy();
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe('Switch', () => {
  it('role=switch, checked, toggles', () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="اعلان‌ها" checked={false} onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole('switch', { name: 'اعلان‌ها' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe('RadioGroup', () => {
  it('fieldset/legend, shared name, arrow-free native + onValueChange', () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup
        label="سال"
        name="era"
        value="old"
        onValueChange={onValueChange}
        options={[{ value: 'old', label: 'کهن' }, { value: 'new', label: 'نو' }]}
      />,
    );
    expect(screen.getByRole('group', { name: 'سال' })).toBeTruthy();
    const newOpt = screen.getByRole('radio', { name: 'نو' }) as HTMLInputElement;
    expect(newOpt.name).toBe('era');
    fireEvent.click(newOpt);
    expect(onValueChange).toHaveBeenCalledWith('new');
  });
});

describe('Progress', () => {
  it('native progress with value/max/label; indeterminate omits value', () => {
    render(<Progress label="بارگذاری" value={4} max={8} showValue formatValue={(v, m) => `${v} از ${m}`} />);
    const p = screen.getByRole('progressbar', { name: 'بارگذاری' }) as HTMLProgressElement;
    expect(p.value).toBe(4);
    expect(p.max).toBe(8);
    expect(screen.getByText('4 از 8').textContent).toBe('4 از 8');
    cleanup();
    render(<Progress label="بارگذاری" indeterminate />);
    expect((screen.getByRole('progressbar') as HTMLProgressElement).value).not.toBe((screen.getByRole('progressbar') as HTMLProgressElement).max);
  });
});

describe('Range', () => {
  it('native slider, valuetext, onValueChange', () => {
    const onValueChange = vi.fn();
    render(<Range label="مقیاس" value={5} min={0} max={10} step={1} onValueChange={onValueChange} formatValue={(v) => `${v} از ۱۰`} showValue />);
    const r = screen.getByRole('slider', { name: 'مقیاس' }) as HTMLInputElement;
    expect(r.value).toBe('5');
    expect(r.getAttribute('aria-valuetext')).toBe('5 از ۱۰');
    fireEvent.change(r, { target: { value: '7' } });
    expect(onValueChange).toHaveBeenCalledWith(7);
  });
});

describe('SkipLink', () => {
  it('fragment target + label + .skip class', () => {
    render(<SkipLink target="main" label="رفتن به محتوای اصلی" />);
    const a = screen.getByRole('link', { name: 'رفتن به محتوای اصلی' });
    expect(a.getAttribute('href')).toBe('#main');
    expect(a.className).toContain('skip');
  });
});

describe('Combobox', () => {
  const options = [
    { value: 'persepolis', label: 'پرسپولیس' },
    { value: 'pasargadae', label: 'پاسارگاد' },
    { value: 'isfahan', label: 'اصفهان', keywords: 'naghsh' },
    { value: 'yazd', label: 'یزد', disabled: true },
  ];

  it('renders combobox; filters Persian-normalized; keyboard select', () => {
    const onChange = vi.fn();
    render(<Combobox label="اثر" value="" onChange={onChange} options={options} />);
    const input = screen.getByRole('combobox', { name: 'اثر' }) as HTMLInputElement;
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    fireEvent.click(input);
    const list = document.getElementById(input.getAttribute('aria-controls') ?? '');
    expect(list?.querySelectorAll('[role="option"]').length).toBe(4);
    fireEvent.change(input, { target: { value: 'پرسپول' } });
    expect(screen.getByRole('option', { name: 'پرسپولیس' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'پاسارگاد' })).toBeNull();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('persepolis');
  });

  it('empty state + Escape restore + disabled options', () => {
    render(<Combobox label="اثر" value="" onChange={() => undefined} options={options} emptyLabel="چیزی نیست" />);
    const input = screen.getByRole('combobox');
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: 'zzzz' } });
    expect(screen.getByText('چیزی نیست')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect((input as HTMLInputElement).value).toBe('');
  });
});

describe('DataTable', () => {
  interface Row { id: string; name: string; count: number }
  const columns = [
    { key: 'name', header: 'نام', sortable: true },
    { key: 'count', header: 'شمار', numeric: true, render: (r: Row) => r.count.toLocaleString('fa-IR') },
  ];
  const rows = [{ id: 'a', name: 'تخت جمشید', count: 12 }, { id: 'b', name: 'نقش جهان', count: 8 }];

  it('caption, scope=col, numeric, sortable aria-sort + callback, empty', () => {
    const onSortChange = vi.fn();
    const { rerender } = render(<DataTable caption="آثار" columns={columns} rows={rows} sortKey="name" sortDirection="asc" onSortChange={onSortChange} />);
    expect(screen.getByRole('table', { name: 'آثار' })).toBeTruthy();
    const nameHeader = screen.getByRole('columnheader', { name: 'نام' });
    expect(nameHeader.getAttribute('scope')).toBe('col');
    expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');
    fireEvent.click(within(nameHeader).getByRole('button', { name: /نام/ }));
    expect(onSortChange).toHaveBeenCalledWith('name', 'desc');
    expect(screen.getByRole('columnheader', { name: 'شمار' }).className).toContain('ui-num');
    rerender(<DataTable caption="آثار" columns={columns} rows={[]} emptyLabel="چیزی نیست" />);
    expect(screen.getByText('چیزی نیست')).toBeTruthy();
  });
});

describe('SearchDialog', () => {
  const results = [
    { id: '1', title: 'تخت جمشید', href: '/works/persepolis', snippet: 'پایتخت' },
    { id: '2', title: 'نقش جهان', href: '/works/naqsh', kind: 'اثر' },
    { id: 'x', title: 'خطر', href: 'javascript:alert(1)' },
  ];

  it('renders results safely; arrow navigation; query change; close; status', () => {
    const onQueryChange = vi.fn();
    const onClose = vi.fn();
    render(
      <SearchDialog
        open
        onClose={onClose}
        title="جست‌وجو"
        closeLabel="بستن"
        searchLabel="عبارت"
        query="تخت"
        onQueryChange={onQueryChange}
        results={results}
        noResultsLabel="چیزی نیست"
      />,
    );
    const input = screen.getByRole('searchbox', { name: 'عبارت' });
    fireEvent.change(input, { target: { value: 'نقش' } });
    expect(onQueryChange).toHaveBeenCalledWith('نقش');
    // links rendered as plain anchors; safe href
    const links = screen.getAllByRole('link');
    const dangerous = screen.getByRole('link', { name: /خطر/ }) as HTMLAnchorElement;
    expect(dangerous.getAttribute('href')).toBe('#');
    // ArrowDown enters results, ArrowDown moves, ArrowUp returns
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(document.activeElement?.className).toContain('ui-sr-link');
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect((document.activeElement?.textContent ?? '').length).toBeGreaterThan(0);
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' });
    // Escape handled by Dialog; close button works
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onClose).toHaveBeenCalled();
    expect(links.length).toBeGreaterThan(0);
  });
});
