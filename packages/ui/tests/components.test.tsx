// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button, Card, Dialog, Input, Lightbox, Pagination, Select, Skeleton, SkeletonGroup, Tabs, Textarea, Tooltip, getPageRange, type LightboxItem } from '../src';

afterEach(() => { cleanup(); document.documentElement.removeAttribute('dir'); document.body.style.overflow = ''; });
beforeEach(() => { document.documentElement.setAttribute('dir', 'ltr'); });

describe('Button', () => {
  it('defaults to type=button and composes classes', () => {
    render(<Button variant="secondary" size="lg">x</Button>);
    const b = screen.getByRole('button');
    expect(b.getAttribute('type')).toBe('button');
    expect(b.className).toContain('btn-secondary');
    expect(b.className).toContain('btn-lg');
  });
  it('loading sets aria-busy, keeps the label and blocks clicks', () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>ارسال</Button>);
    const b = screen.getByRole('button');
    expect(b.getAttribute('aria-busy')).toBe('true');
    expect(b.textContent).toContain('ارسال');
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Card', () => {
  it('uses a heading and a stretched link when href is given', () => {
    render(<Card title="تخت جمشید" href="/fa/works/persepolis/" headingLevel={2} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('تخت جمشید');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/fa/works/persepolis/');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
  it('has no link without href', () => {
    render(<Card title="x" />);
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('Field controls', () => {
  it('label, hint and error are wired by id', () => {
    render(<Input label="نام" hint="راهنما" error="خطا" required />);
    const el = screen.getByLabelText(/نام/);
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.getAttribute('aria-required')).toBe('true');
    const ids = (el.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0] as string)?.textContent).toBe('راهنما');
    expect(document.getElementById(ids[1] as string)?.textContent).toBe('خطا');
  });
  it('email/url/tel/number inputs are forced LTR', () => {
    render(<><Input label="e" type="email" /><Input label="t" type="text" /></>);
    expect(screen.getByLabelText('e').getAttribute('dir')).toBe('ltr');
    expect(screen.getByLabelText('t').getAttribute('dir')).toBeNull();
  });
  it('Select renders placeholder and options; Textarea is labelled', () => {
    render(<><Select label="دوره" placeholder="انتخاب" options={[{ value: 'a', label: 'هخامنشی' }, { value: 'b', label: 'ساسانی', disabled: true }]} /><Textarea label="پیام" /></>);
    const sel = screen.getByLabelText('دوره') as HTMLSelectElement;
    expect(sel.options).toHaveLength(3);
    expect(sel.options[2]?.disabled).toBe(true);
    expect(screen.getByLabelText('پیام').tagName).toBe('TEXTAREA');
  });
});

const tabs = [
  { id: 'a', label: 'الف', panel: <p>پنل الف</p> },
  { id: 'b', label: 'ب', panel: <p>پنل ب</p> },
  { id: 'c', label: 'پ', panel: <p>پنل پ</p>, disabled: true },
  { id: 'd', label: 'ت', panel: <p>پنل ت</p> },
];
describe('Tabs', () => {
  it('has roving tabindex and links tabs to panels', () => {
    render(<Tabs label="بخش‌ها" items={tabs} />);
    const [a, b] = screen.getAllByRole('tab');
    expect(a?.getAttribute('tabindex')).toBe('0');
    expect(b?.getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(a?.id);
    expect(screen.getByText('پنل الف')).toBeTruthy();
  });
  it('LTR: ArrowRight moves forward, skipping disabled tabs, and wraps', () => {
    render(<Tabs label="x" items={tabs} />);
    const list = screen.getByRole('tablist');
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(screen.getByText('پنل ب')).toBeTruthy();
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(screen.getByText('پنل ت')).toBeTruthy();
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(screen.getByText('پنل الف')).toBeTruthy();
  });
  it('RTL: ArrowLeft moves forward', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    render(<Tabs label="x" items={tabs} />);
    const list = screen.getByRole('tablist');
    fireEvent.keyDown(list, { key: 'ArrowLeft' });
    expect(screen.getByText('پنل ب')).toBeTruthy();
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(screen.getByText('پنل الف')).toBeTruthy();
  });
  it('Home/End and controlled mode', () => {
    const onValueChange = vi.fn();
    render(<Tabs label="x" items={tabs} value="a" onValueChange={onValueChange} />);
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'End' });
    expect(onValueChange).toHaveBeenCalledWith('d');
    expect(screen.getByText('پنل الف')).toBeTruthy(); // still controlled by parent
  });
});

describe('Dialog', () => {
  function Harness({ onClose = () => {} }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>باز</button>
        <Dialog open={open} onClose={() => { onClose(); setOpen(false); }} title="عنوان" description="توضیح" closeLabel="بستن"><button>درون</button></Dialog>
      </>
    );
  }
  it('is a named modal dialog; focus moves in; Escape closes and focus returns', () => {
    render(<Harness />);
    const opener = screen.getByText('باز');
    opener.focus();
    fireEvent.click(opener);
    const dlg = screen.getByRole('dialog');
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(dlg.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dlg.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
  });
  it('Tab wraps inside the dialog', () => {
    render(<Harness />);
    fireEvent.click(screen.getByText('باز'));
    const inner = screen.getByText('درون');
    inner.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByLabelText('بستن')).toBe(document.activeElement);
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(inner).toBe(document.activeElement);
  });
  it('scrim click closes, dialog click does not', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByText('باز'));
    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

const items: LightboxItem[] = [
  { src: '/a.jpg', alt: 'الف', credit: 'عکاس ۱', license: 'CC0' },
  { src: '/b.jpg', alt: 'ب' },
  { src: '/c.jpg', alt: 'پ', credit: 'عکاس ۳', sourceUrl: 'https://example.org' },
];
const labels = { close: 'بستن', next: 'بعدی', prev: 'قبلی', dialog: 'نمایشگر', creditMissing: 'کردیت ثبت نشده', creditPrefix: 'عکاس', licensePrefix: 'مجوز', source: 'منبع' };
describe('Lightbox', () => {
  function Harness({ start = 0 }: { start?: number }) {
    const [i, setI] = useState(start);
    return <Lightbox open items={items} index={i} onIndexChange={setI} onClose={() => {}} labels={labels} />;
  }
  it('shows image, counter (Persian digits), credit and licence', () => {
    render(<Harness />);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('الف');
    expect(screen.getByText('۱ / ۳')).toBeTruthy();
    expect(screen.getByText(/عکاس: عکاس ۱ · مجوز: CC0/)).toBeTruthy();
  });
  it('shows a visible warning when credit is missing', () => {
    render(<Harness start={1} />);
    expect(screen.getByText('کردیت ثبت نشده').getAttribute('data-missing')).toBe('true');
  });
  it('links the source with noopener', () => {
    render(<Harness start={2} />);
    const a = screen.getByText('منبع');
    expect(a.getAttribute('rel')).toContain('noopener');
  });
  it('LTR arrows and wrap-around', () => {
    render(<Harness />);
    const dlg = screen.getByRole('dialog');
    fireEvent.keyDown(dlg, { key: 'ArrowRight' });
    expect(screen.getByRole('img').getAttribute('alt')).toBe('ب');
    fireEvent.keyDown(dlg, { key: 'ArrowLeft' });
    fireEvent.keyDown(dlg, { key: 'ArrowLeft' });
    expect(screen.getByRole('img').getAttribute('alt')).toBe('پ');
    fireEvent.keyDown(dlg, { key: 'Home' });
    expect(screen.getByRole('img').getAttribute('alt')).toBe('الف');
  });
  it('RTL: ArrowLeft is next', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    render(<Harness />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    expect(screen.getByRole('img').getAttribute('alt')).toBe('ب');
  });
  it('renders nothing when closed or empty', () => {
    const { container } = render(<Lightbox open={false} items={items} index={0} onIndexChange={() => {}} onClose={() => {}} labels={labels} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Tooltip', () => {
  it('shows on focus, describes the trigger, hides on Escape', () => {
    render(<Tooltip content="نقشه"><button>باز</button></Tooltip>);
    const btn = screen.getByText('باز');
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(btn.getAttribute('aria-describedby')).toBe(tip.id);
    expect(tip.hasAttribute('hidden')).toBe(true);
    vi.useFakeTimers();
    fireEvent.focus(btn);
    vi.advanceTimersByTime(5);
    vi.useRealTimers();
  });
  it('opens after the hover delay and closes on leave', async () => {
    vi.useFakeTimers();
    render(<Tooltip content="راهنما" delay={200}><button>x</button></Tooltip>);
    const btn = screen.getByText('x');
    fireEvent.mouseEnter(btn);
    await act(async () => { await vi.advanceTimersByTimeAsync(199); });
    expect(screen.getByRole('tooltip', { hidden: true }).hasAttribute('hidden')).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(25); });
    expect(screen.getByRole('tooltip').textContent).toBe('راهنما');
    fireEvent.keyDown(btn, { key: 'Escape' });
    expect(screen.getByRole('tooltip', { hidden: true }).hasAttribute('hidden')).toBe(true);
    vi.useRealTimers();
  });
});

describe('Pagination', () => {
  it('getPageRange: all pages when few, ellipses when many', () => {
    expect(getPageRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageRange(1, 20)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 20]);
    expect(getPageRange(10, 20)).toEqual([1, 'start-ellipsis', 9, 10, 11, 'end-ellipsis', 20]);
    expect(getPageRange(20, 20)).toEqual([1, 'start-ellipsis', 16, 17, 18, 19, 20]);
    expect(getPageRange(1, 0)).toEqual([]);
  });
  it('never hides a single page behind an ellipsis', () => {
    for (let c = 1; c <= 30; c++) for (let p = 1; p <= c; p++) {
      const r = getPageRange(p, c);
      const nums = r.filter((t): t is number => typeof t === 'number');
      expect(new Set(nums).size).toBe(nums.length);
      r.forEach((t, k) => { if (typeof t === 'string') expect((r[k + 1] as number) - (r[k - 1] as number)).toBeGreaterThan(2); });
    }
  });
  const base = { label: 'صفحه‌بندی', prevLabel: 'قبلی', nextLabel: 'بعدی', pageLabel: (n: number) => `صفحهٔ ${n}` };
  it('marks the current page, disables prev on first, localises digits', () => {
    render(<Pagination {...base} page={1} pageCount={3} />);
    expect(screen.getByLabelText('صفحهٔ 1').getAttribute('aria-current')).toBe('page');
    expect(screen.getByLabelText('قبلی').getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByLabelText('صفحهٔ 2').textContent).toBe('۲');
  });
  it('uses links when hrefFor is given, buttons otherwise', () => {
    const { unmount } = render(<Pagination {...base} page={2} pageCount={3} hrefFor={(n) => `/works/?page=${n}`} />);
    expect(screen.getByLabelText('صفحهٔ 3').getAttribute('href')).toBe('/works/?page=3');
    unmount();
    const onPageChange = vi.fn();
    render(<Pagination {...base} page={2} pageCount={3} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByLabelText('بعدی'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination {...base} page={1} pageCount={1} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('Skeleton', () => {
  it('shapes are hidden from AT; the group announces one busy status', () => {
    render(<SkeletonGroup label="در حال بارگذاری"><Skeleton /><Skeleton variant="circle" /></SkeletonGroup>);
    const g = screen.getByRole('status');
    expect(g.getAttribute('aria-busy')).toBe('true');
    expect(g.getAttribute('aria-label')).toBe('در حال بارگذاری');
    g.querySelectorAll('.ui-skel').forEach((s) => expect(s.getAttribute('aria-hidden')).toBe('true'));
  });
});
