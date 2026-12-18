// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CommandPalette,
  GlassHeader,
  HaloCard,
  IwanMobileMenu,
  LightFrame,
  Panorama360,
  SpecularItem,
  SpecularStrip,
} from '../src';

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

function rect(width = 200, height = 100, left = 0, top = 0): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  } as DOMRect;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.style.overflow = '';
  document.documentElement.removeAttribute('dir');
});

describe('HaloCard', () => {
  it('tracks the pointer, centres on leave/focus and exposes glass/museum/focusable classes', () => {
    render(
      <HaloCard title="عنوان" kicker="دسته" glass museum focusable className="extra" style={{ padding: 4 }}>
        <p>متن کارت</p>
      </HaloCard>,
    );
    const card = screen.getByText('متن کارت').closest('.ds-halo-card') as HTMLElement;
    expect(card.className).toBe('ds-halo-card is-glass is-museum is-focusable extra');
    expect(card.getAttribute('role')).toBe('group');
    expect(card.tabIndex).toBe(0);
    expect(card.style.padding).toBe('4px');
    expect(card.querySelectorAll('.ds-halo, .ds-rim')).toHaveLength(2);

    card.getBoundingClientRect = () => rect();
    fireEvent.pointerMove(card, { clientX: 50, clientY: 25 });
    expect(card.style.getPropertyValue('--mx')).toBe('25%');
    expect(card.style.getPropertyValue('--my')).toBe('25%');
    expect(card.style.getPropertyValue('--mxdeg')).toMatch(/deg$/);

    fireEvent.pointerLeave(card);
    expect(card.style.getPropertyValue('--mx')).toBe('50%');
    expect(card.style.getPropertyValue('--my')).toBe('50%');
    expect(card.style.getPropertyValue('--mxdeg')).toBe('0deg');

    fireEvent.focus(card);
    expect(card.style.getPropertyValue('--mx')).toBe('50%');
    fireEvent.blur(card);
    expect(card.style.getPropertyValue('--mxdeg')).toBe('0deg');
  });

  it('renders an anchor when href is set and ignores pointer movement on a zero-size box', () => {
    render(
      <HaloCard href="/fa/works/" focusable={false}>
        <span>لینک</span>
      </HaloCard>,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/fa/works/');
    expect(link.className).toBe('ds-halo-card');
    expect(link.querySelector('.ds-kicker')).toBeNull();
    expect(link.querySelector('h3')).toBeNull();
    fireEvent.pointerMove(link, { clientX: 10, clientY: 10 });
    expect(link.style.getPropertyValue('--mx')).toBe('');
    fireEvent.pointerLeave(link);
    expect(link.style.getPropertyValue('--mx')).toBe('50%');
  });
});

describe('LightFrame', () => {
  it('renders the layered frame with keyboard support and pointer variables', () => {
    render(
      <LightFrame focusable label="کادر تصویر" museum className="extra">
        <img alt="اثر" src="/x.jpg" />
      </LightFrame>,
    );
    const figure = screen.getByRole('group', { name: 'کادر تصویر' });
    expect(figure.tagName).toBe('FIGURE');
    expect(figure.className).toBe('ds-frame has-reflect has-grain is-museum is-focusable extra');
    expect(figure.tabIndex).toBe(0);
    expect(figure.querySelectorAll('.ds-frame-halo, .ds-frame-rim, .ds-frame-glint, .ds-frame-grain')).toHaveLength(5);

    figure.getBoundingClientRect = () => rect();
    fireEvent.pointerMove(figure, { clientX: 100, clientY: 50 });
    expect(figure.style.getPropertyValue('--mx')).toBe('50%');
    expect(figure.style.getPropertyValue('--my')).toBe('50%');
    fireEvent.pointerLeave(figure);
    expect(figure.style.getPropertyValue('--my')).toBe('42%');
    fireEvent.focus(figure);
    expect(figure.style.getPropertyValue('--my')).toBe('42%');
    fireEvent.blur(figure);
    expect(figure.style.getPropertyValue('--mxdeg')).toBe('0deg');
  });

  it('can disable reflection/grain and remain a plain figure', () => {
    const { container } = render(
      <LightFrame reflect={false} grain={false}>
        <span>محتوا</span>
      </LightFrame>,
    );
    const figure = container.querySelector('figure') as HTMLElement;
    expect(figure.className).toBe('ds-frame');
    expect(figure.hasAttribute('role')).toBe(false);
    expect(figure.hasAttribute('aria-label')).toBe(false);
    expect(figure.tabIndex).toBe(-1);
    // zero-size box: pointer move leaves the CSS variables untouched
    fireEvent.pointerMove(figure, { clientX: 5, clientY: 5 });
    expect(figure.style.getPropertyValue('--mx')).toBe('');
  });
});

describe('Panorama360', () => {
  it('renders a self-hosted panorama image with caption and optional credit', () => {
    render(<Panorama360 src="/pan.jpg" alt="نمای ۳۶۰" label="پانوراما" credit="میراث" width={800} height={400} className="wide" />);
    const figure = screen.getByRole('figure', { name: 'پانوراما' });
    const img = screen.getByRole('img', { name: 'نمای ۳۶۰' });
    expect(figure.className).toContain('wide');
    expect(img.getAttribute('src')).toBe('/pan.jpg');
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('400');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(figure.querySelector('figcaption')?.textContent).toBe('نمای ۳۶۰ · میراث');
  });

  it('omits credit and returns nothing without a panorama source', () => {
    const { rerender, container } = render(<Panorama360 src="/pan.jpg" alt="نمای ۳۶۰" />);
    expect(screen.getByRole('figure', { name: 'نمای ۳۶۰' }).querySelector('figcaption')?.textContent).toBe('نمای ۳۶۰');
    rerender(<Panorama360 alt="بدون منبع" />);
    expect(container.firstChild).toBeNull();
  });

  it('uses VideoFacade for video360 mode and starts playback on click', () => {
    render(
      <Panorama360
        mode="video360"
        videoSrc="/pan.mp4"
        poster="/pan.jpg"
        alt="ویدیوی ۳۶۰"
        label="پانورامای ویدیویی"
        captionsSrc="/pan.vtt"
        captionsLang="fa"
        captionsLabel="زیرنویس"
        playLabel="پخش ویدیو"
        credit="میراث"
        className="video"
      />,
    );
    const play = screen.getByRole('button', { name: 'پخش ویدیو' });
    fireEvent.click(play);
    const video = screen.getByLabelText('پانورامای ویدیویی');
    expect(video.tagName).toBe('VIDEO');
    expect(video.querySelector('source')?.getAttribute('src')).toBe('/pan.mp4');
    expect(video.querySelector('track')?.getAttribute('src')).toBe('/pan.vtt');
    expect(screen.getByText('ویدیوی ۳۶۰')).toBeTruthy();
  });
});

describe('SpecularStrip', () => {
  it('renders an accessible list rail and items with optional classes/styles', () => {
    render(
      <SpecularStrip label="نوار آثار" className="extra">
        <SpecularItem className="first" style={{ color: 'red' }}>یک</SpecularItem>
        <SpecularItem>دو</SpecularItem>
      </SpecularStrip>,
    );
    const rail = screen.getByRole('list', { name: 'نوار آثار' });
    expect(rail.className).toBe('ds-strip extra');
    expect(rail.tabIndex).toBe(0);
    const items = screen.getAllByRole('listitem');
    expect(items[0]?.className).toBe('ds-strip-item first');
    expect(items[0]?.style.color).toBe('red');
    expect(items[1]?.className).toBe('ds-strip-item');
  });

  it('renders without a label', () => {
    const { container } = render(
      <SpecularStrip>
        <SpecularItem>x</SpecularItem>
      </SpecularStrip>,
    );
    const rail = container.querySelector('.ds-strip') as HTMLElement;
    expect(rail.className).toBe('ds-strip');
    expect(rail.hasAttribute('aria-label')).toBe(false);
  });
});

describe('GlassHeader', () => {
  it('switches data-scrolled on scroll', () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    render(<GlassHeader className="top" threshold={10}>سرصفحه</GlassHeader>);
    const header = screen.getByText('سرصفحه').closest('header') as HTMLElement;
    expect(header.className).toBe('he-glass-header top');
    expect(header.dataset.scrolled).toBe('false');
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 40 });
    fireEvent.scroll(window);
    expect(header.dataset.scrolled).toBe('true');
  });
});

describe('IwanMobileMenu', () => {
  it('returns nothing while closed', () => {
    const { container } = render(
      <IwanMobileMenu open={false} links={[]} label="منو" closeLabel="بستن" onClose={() => undefined} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders safe links, closes on link/close/Escape and uses the default className', () => {
    const onClose = vi.fn();
    render(
      <IwanMobileMenu
        open
        links={[
          { href: '/fa/', label: 'خانه' },
          { href: 'javascript:alert(1)', label: 'نشانی ناامن' },
        ]}
        label="منوی اصلی"
        closeLabel="بستن منو"
        onClose={onClose}
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'منوی اصلی' });
    expect(dialog.className).toBe('he-iwan-menu');
    const links = screen.getAllByRole('link');
    expect(links[0]?.getAttribute('href')).toBe('/fa/');
    expect(links[1]?.getAttribute('href')).toBe('#');
    fireEvent.click(links[0] as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'بستن منو' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('CommandPalette', () => {
  const groups = [
    { heading: 'آثار', items: [{ id: 'p', label: 'تخت جمشید', href: '/fa/works/persepolis/', meta: 'فارس' }] },
    { heading: 'دوره‌ها', items: [{ id: 's', label: 'هخامنشیان', href: '/fa/periods/achaemenid/' }] },
  ];

  it('opens with Ctrl+K / Cmd+K while closed and tolerates a missing onOpen', () => {
    const onOpen = vi.fn();
    const { rerender } = render(
      <CommandPalette open={false} groups={groups} label="فرمان" placeholder="جستجو" emptyLabel="خالی" onClose={() => undefined} onOpen={onOpen} />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(onOpen).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'K', metaKey: true });
    expect(onOpen).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(window, { key: 'x', ctrlKey: true });
    expect(onOpen).toHaveBeenCalledTimes(2);
    rerender(
      <CommandPalette open={false} groups={groups} label="فرمان" placeholder="جستجو" emptyLabel="خالی" onClose={() => undefined} />,
    );
    expect(() => fireEvent.keyDown(window, { key: 'k', ctrlKey: true })).not.toThrow();
  });

  it('filters with Persian normalization, navigates with the keyboard and handles empty results', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    render(
      <CommandPalette
        open
        groups={groups}
        label="فرمان"
        placeholder="جستجو"
        emptyLabel="نتیجه‌ای نیست"
        onClose={onClose}
        onNavigate={onNavigate}
        className="palette"
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'فرمان' });
    expect(dialog.className).toContain('palette');
    const input = screen.getByRole('combobox');
    expect(screen.getAllByRole('option')).toHaveLength(2);

    fireEvent.change(input, { target: { value: 'تَخت' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option').getAttribute('href')).toBe('/fa/works/persepolis/');
    expect(screen.getByRole('option').getAttribute('aria-selected')).toBe('true');

    fireEvent.mouseEnter(screen.getByRole('option'));
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByRole('option').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(screen.getByRole('option').getAttribute('aria-selected')).toBe('true');

    fireEvent.change(input, { target: { value: 'فارس' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('/fa/works/persepolis/');

    fireEvent.change(input, { target: { value: 'هیچ‌چیز' } });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('نتیجه‌ای نیست')).toBeTruthy();

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('option')[1] as HTMLElement);
    expect(onNavigate).toHaveBeenLastCalledWith('/fa/periods/achaemenid/');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
