// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HotspotImage, NegargarLightbox, Slideshow } from '../src';

// jsdom does not ship PointerEvent; without it fireEvent.pointerMove drops clientX/clientY.
if (typeof window.PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
    }
  }
  Object.defineProperty(window, 'PointerEvent', { configurable: true, value: PointerEventPolyfill });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.style.overflow = '';
  document.documentElement.removeAttribute('dir');
});

describe('HotspotImage', () => {
  const hotspots = [
    { id: 'a', x: 20, y: 30, label: 'نقطه الف', body: 'توضیح الف' },
    { id: 'b', x: 70, y: 80, label: 'نقطه ب' },
  ];

  it('toggles hotspot cards, closes with the card button and supports no body', () => {
    render(<HotspotImage src="/plan.jpg" alt="نقشه" width={800} height={500} hotspots={hotspots} label="نقاط دیدنی" closeLabel="بستن کارت" className="plan" />);
    const figure = screen.getByRole('group', { name: 'نقاط دیدنی' });
    expect(figure.className).toContain('plan');
    const img = screen.getByRole('img', { name: 'نقشه' });
    expect(img.getAttribute('width')).toBe('800');

    const [first, second] = screen.getAllByRole('button', { name: /نقطه/ });
    fireEvent.click(first as HTMLElement);
    expect(first?.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('status').textContent).toContain('توضیح الف');
    fireEvent.click(first as HTMLElement);
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(second as HTMLElement);
    expect(second?.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('status').textContent).toContain('نقطه ب');
    fireEvent.click(screen.getByRole('button', { name: 'بستن کارت' }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('uses the default close label', () => {
    render(<HotspotImage src="/plan.jpg" alt="نقشه" hotspots={hotspots} label="نقاط" />);
    fireEvent.click(screen.getByRole('button', { name: 'نقطه الف' }));
    expect(screen.getByRole('button', { name: 'بستن' })).toBeTruthy();
  });
});

describe('Slideshow', () => {
  const slides = [
    { src: '/a.jpg', alt: 'یک', caption: 'تصویر یک', credit: 'عکس: الف' },
    { src: '/b.jpg', alt: 'دو' },
  ];

  it('returns nothing when closed or empty', () => {
    const { container, rerender } = render(
      <Slideshow slides={slides} open={false} onClose={() => undefined} label="اسلاید" />,
    );
    expect(container.firstChild).toBeNull();
    rerender(<Slideshow slides={[]} open onClose={() => undefined} label="اسلاید" />);
    expect(container.firstChild).toBeNull();
  });

  it('navigates with buttons and LTR/RTL arrow keys and wraps around', () => {
    const onClose = vi.fn();
    render(<Slideshow slides={slides} open onClose={onClose} label="اسلایدها" closeLabel="بستن" prevLabel="قبلی" nextLabel="بعدی" className="show" />);
    const dialog = screen.getByRole('dialog', { name: 'اسلایدها' });
    expect(dialog.className).toContain('show');
    expect(screen.getByRole('img', { name: 'یک' })).toBeTruthy();
    expect(screen.getByText('عکس: الف')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }));
    expect(screen.getByRole('img', { name: 'دو' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }));
    expect(screen.getByRole('img', { name: 'یک' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'قبلی' }));
    expect(screen.getByRole('img', { name: 'دو' })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('img', { name: 'یک' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('img', { name: 'دو' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Tab' });

    document.documentElement.setAttribute('dir', 'rtl');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('img', { name: 'یک' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('img', { name: 'دو' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onClose).toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('NegargarLightbox', () => {
  const labels = {
    dialog: 'نمایشگر',
    close: 'بستن',
    prev: 'قبلی',
    next: 'بعدی',
    zoomIn: 'بزرگ‌نمایی',
    zoomOut: 'کوچک‌نمایی',
    creditMissing: 'اعتبار نامشخص',
  };
  const items = [
    { src: '/1.jpg', alt: 'یک', caption: 'نگاره یک', credit: 'موزه', license: 'CC', sourceUrl: 'https://example.org/1' },
    { src: '/2.jpg', alt: 'دو' },
  ];

  it('returns nothing for an empty list or an out-of-range index', () => {
    const { container, rerender } = render(
      <NegargarLightbox items={[]} index={0} onIndexChange={() => undefined} onClose={() => undefined} labels={labels} />,
    );
    expect(container.firstChild).toBeNull();
    rerender(<NegargarLightbox items={items} index={9} onIndexChange={() => undefined} onClose={() => undefined} labels={labels} />);
    expect(container.firstChild).toBeNull();
  });

  it('zooms, resets, pans, navigates by buttons/keys and renders metadata with graceful fallbacks', () => {
    const onIndexChange = vi.fn();
    const onClose = vi.fn();
    render(
      <NegargarLightbox
        items={items}
        index={0}
        onIndexChange={onIndexChange}
        onClose={onClose}
        labels={labels}
        className="viewer"
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'نمایشگر' });
    expect(dialog.className).toContain('viewer');
    const img = screen.getByRole('img', { name: 'یک' });
    expect(screen.getByText('نگاره یک')).toBeTruthy();
    expect(screen.getByText('موزه · CC')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'منبع' }).getAttribute('href')).toBe('https://example.org/1');

    fireEvent.click(screen.getByRole('button', { name: 'بزرگ‌نمایی' }));
    expect(img.style.transform).toContain('scale(1.25)');
    for (let i = 0; i < 10; i += 1) fireEvent.click(screen.getByRole('button', { name: 'بزرگ‌نمایی' }));
    expect(img.style.transform).toContain('scale(3)');
    for (let i = 0; i < 12; i += 1) fireEvent.click(screen.getByRole('button', { name: 'کوچک‌نمایی' }));
    expect(img.style.transform).toContain('scale(1)');

    const stage = img.parentElement as HTMLElement;
    const setCapture = vi.fn();
    const releaseCapture = vi.fn();
    Object.defineProperty(stage, 'setPointerCapture', { configurable: true, value: setCapture });
    Object.defineProperty(stage, 'releasePointerCapture', { configurable: true, value: releaseCapture });
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(stage, { clientX: 35, clientY: 45 });
    expect(img.style.transform).toContain('translate(25px, 35px)');
    fireEvent.pointerUp(stage, { pointerId: 1 });
    expect(setCapture).toHaveBeenCalledWith(1);
    expect(releaseCapture).toHaveBeenCalledWith(1);
    fireEvent.pointerMove(stage, { clientX: 100, clientY: 100 });
    expect(img.style.transform).toContain('translate(25px, 35px)');
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerCancel(stage, { pointerId: 1 });

    fireEvent.keyDown(window, { key: '+' });
    fireEvent.keyDown(window, { key: '=' });
    fireEvent.keyDown(window, { key: '-' });
    fireEvent.keyDown(window, { key: '0' });
    expect(img.style.transform).toContain('scale(1)');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('button', { name: 'قبلی' }));
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }));
    expect(onIndexChange).toHaveBeenCalled();

    document.documentElement.setAttribute('dir', 'rtl');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('button', { name: 'قبلی' }));
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }));

    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the missing-credit fallback without caption/license/source link', () => {
    render(
      <NegargarLightbox
        items={[{ src: '/2.jpg', alt: 'دو' }]}
        index={0}
        onIndexChange={() => undefined}
        onClose={() => undefined}
        labels={labels}
      />,
    );
    expect(screen.getByText(labels.creditMissing)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
