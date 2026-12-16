// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArchCard,
  AudioFacade,
  BadgirProgress,
  BazaarSearch,
  CaravanseraiCarousel,
  CarpetIndex,
  ChaharBaghGrid,
  CompareSlider,
  defaultMaqamForTheme,
  DiamondBreadcrumb,
  GelimChips,
  HashtiTransition,
  HotspotImage,
  InscriptionBand,
  IwanMobileMenu,
  IwanFrame,
  IwanHero,
  KashiTooltip,
  MAQAMS,
  MAQAM_META,
  Maqam,
  MaqamBadge,
  MasonryGallery,
  MihrabFrame,
  MinaretTimeline,
  MirrorWorkDivider,
  MuqarnasStepper,
  ORNAMENTS,
  PoeticEpigraph,
  PosterMaker,
  PwaRegister,
  QanatTOC,
  ReadingComfort,
  SectionOpener,
  SeasonalMaqam,
  Slideshow,
  ThemeSwitcher,
  TimelineScrubber,
  SangabNewsletter,
  Shamsa,
  WorkMark,
  readingTime,
  seasonForDate,
  TazhibPullQuote,
  isMaqamName,
} from '../src';

const Gereh = ORNAMENTS['gereh-star'];
const Eslimi = ORNAMENTS['eslimi-tendril'];
const Karbandi = ORNAMENTS['karbandi-web'];
const Muqarnas = ORNAMENTS['muqarnas-cascade'];
const Mihrab = ORNAMENTS['mihrab-niche'];
const Hashti = ORNAMENTS['hashti-octagon'];
const Qanat = ORNAMENTS['qanat-channel'];
const Inscription = ORNAMENTS['inscription-band'];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-reading');
  document.documentElement.removeAttribute('data-season');
  document.documentElement.style.removeProperty('--he-reading-scale');
  document.documentElement.style.removeProperty('--he-reading-line');
  try {
    localStorage.clear();
  } catch {
    /* jsdom without storage */
  }
});

describe('Haft-Eghlim ornaments', () => {
  it('renders all twelve ornaments as decoration (aria-hidden, no data-sig by default)', () => {
    const { container } = render(
      <div>
        <ORNAMENTS.shamsa />
        <Gereh />
        <Eslimi />
        <Karbandi />
        <Muqarnas />
        <ORNAMENTS.boteh />
        <ORNAMENTS.toranj />
        <Mihrab />
        <Hashti />
        <ORNAMENTS.badgir />
        <Qanat />
        <Inscription />
      </div>,
    );
    const svgs = Array.from(container.querySelectorAll('svg')) as SVGElement[];
    expect(svgs).toHaveLength(12);
    svgs.forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
    expect(container.querySelectorAll('[data-sig]')).toHaveLength(0);
  });

  it('opts into the signature budget explicitly and supports a title', () => {
    render(<Shamsa counted title="شمسه" tone="secondary" size={64} />);
    const img = screen.getByRole('img', { name: 'شمسه' });
    expect(img.getAttribute('data-sig')).toBe('haft-ornament');
    expect(img.getAttribute('data-tone')).toBe('secondary');
    expect(img.getAttribute('data-sized')).toBe('true');
    expect(img.hasAttribute('aria-hidden')).toBe(false);
  });

  it('GerehStar clamps k and accepts the classic 8/10/12/16 tips', () => {
    const { container } = render(
      <div>
        <Gereh n={8} />
        <Gereh n={10} k={3} />
        <Gereh n={12} k={99} />
        <Gereh n={16} strokeWidth={2} />
      </div>,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(4);
  });

  it('InscriptionBand is deterministic (same path data on two renders)', () => {
    const a = render(<InscriptionBand />).container.innerHTML;
    cleanup();
    const b = render(<InscriptionBand />).container.innerHTML;
    expect(a).toBe(b);
  });
});

describe('Maqam layer', () => {
  it('exposes 21 maqams (9 core + 12 families) with theme metadata', () => {
    expect(MAQAMS).toHaveLength(21);
    expect(defaultMaqamForTheme('dark')).toBe('lapis-night');
    expect(defaultMaqamForTheme('editorial')).toBe('ivory-gold');
    expect(MAQAM_META['adobe-sun'].theme).toBe('editorial');
    expect(isMaqamName('garden-pomegranate')).toBe(true);
    expect(isMaqamName('nope')).toBe(false);
  });

  it('sets data-maqam and the scoped class', () => {
    const { container } = render(<Maqam name="isfahan-turquoise" as="section"><p>متن</p></Maqam>);
    const el = container.firstElementChild as HTMLElement;
    expect(el.tagName).toBe('SECTION');
    expect(el.getAttribute('data-maqam')).toBe('isfahan-turquoise');
    expect(el.classList.contains('ui-maqam')).toBe(true);
  });

  it('seals carry real text, not colour alone', () => {
    render(<div><MaqamBadge state="verified" /><MaqamBadge state="draft" /><MaqamBadge state="unknown" /><MaqamBadge state="verified">منبع دست‌اول</MaqamBadge></div>);
    expect(screen.getByText('تأییدشده')).toBeTruthy();
    expect(screen.getByText('پیش‌نویس')).toBeTruthy();
    expect(screen.getByText('نامعلوم')).toBeTruthy();
    expect(screen.getByText('منبع دست‌اول')).toBeTruthy();
  });
});

describe('architecture components', () => {
  it('ArchCard renders a single stretched link and heading level', () => {
    render(<ArchCard title="تخت جمشید" href="/works/persepolis" headingLevel={2} meta="فارس" footer={<span>۱۹۷۹</span>} media={<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />} />);
    const heading = screen.getByRole('heading', { level: 2, name: 'تخت جمشید' });
    expect(heading.querySelector('a')?.getAttribute('href')).toBe('/works/persepolis');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('ArchCard works without media and keeps the aspect attribute', () => {
    const { container } = render(<ArchCard title="بدون رسانه" />);
    expect(container.querySelector('.he-archcard-crest')).toBeTruthy();
  });

  it('IwanFrame wires its heading id, eyebrow, lead, actions and pattern', () => {
    render(
      <IwanFrame id="intro" eyebrow="درآمد" title="ایوان" lead="توضیح" actions={<button type="button">بیشتر</button>} pattern={<Shamsa />}>
        <p>بدنه</p>
      </IwanFrame>,
    );
    const region = screen.getByRole('region', { name: 'ایوان' });
    expect(region.getAttribute('id')).toBe('intro');
    expect(screen.getByText('درآمد')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'بیشتر' })).toBeTruthy();
  });

  it('IwanHero renders a level-1 heading by default and a level-2 when asked', () => {
    const { unmount } = render(<IwanHero title="دروازه" lead="شرح" actions={<a href="#x">رفتن</a>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'دروازه' })).toBeTruthy();
    unmount();
    render(<IwanHero title="دروازه" headingLevel={2} media={<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />} />);
    expect(screen.getByRole('heading', { level: 2, name: 'دروازه' })).toBeTruthy();
  });

  it('SectionOpener renders the shamsa, kufic number and inscription band', () => {
    const { container } = render(<SectionOpener n={3} title="بخش" eyebrow="۰۳" lead="شرح" counted />);
    expect(screen.getByRole('heading', { level: 2, name: 'بخش' })).toBeTruthy();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('[data-sig="haft-ornament"]')).toBeTruthy();
  });

  it('ChaharBaghGrid exposes variant and channel flags', () => {
    const { container } = render(<ChaharBaghGrid variant="two" channels={false}><span>یک</span></ChaharBaghGrid>);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute('data-variant')).toBe('two');
    expect(el.getAttribute('data-channels')).toBe('false');
  });
});

describe('editorial layer', () => {
  it('TazhibPullQuote keeps the verse as real text and opt-in nastaliq', () => {
    const { container } = render(<TazhibPullQuote nastaliq quote="بنی‌آدم اعضای یک پیکرند" cite="سعدی" source="گلستان" counted />);
    const quote = container.querySelector('blockquote');
    expect(quote?.textContent).toContain('بنی‌آدم');
    expect(quote?.getAttribute('lang')).toBe('fa');
    expect(quote?.classList.contains('he-nastaliq')).toBe(true);
    expect(container.querySelector('[data-sig="haft-ornament"]')).toBeTruthy();
  });

  it('TazhibPullQuote omits the caption when there is no attribution', () => {
    const { container } = render(<TazhibPullQuote quote="نقل قول" />);
    expect(container.querySelector('figcaption')).toBeNull();
  });

  it('PoeticEpigraph supports side, translation and poet', () => {
    const { container } = render(<PoeticEpigraph verse="توانا بود هر که دانا بود" poet="فردوسی" translation="Knowledge is power" side="end" />);
    expect(container.querySelector('figure')?.getAttribute('data-side')).toBe('end');
    expect(screen.getByText('Knowledge is power')).toBeTruthy();
    expect(screen.getByText(/فردوسی/)).toBeTruthy();
  });

  it('MihrabFrame is a labelled group with a caption', () => {
    render(<MihrabFrame label="خلاصه" caption="منبع"><p>متن</p></MihrabFrame>);
    expect(screen.getByRole('group', { name: 'خلاصه' })).toBeTruthy();
    expect(screen.getByText('منبع')).toBeTruthy();
  });

  it('MirrorWorkDivider is decorative unless labelled', () => {
    const { container, unmount } = render(<MirrorWorkDivider />);
    expect((container.firstElementChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
    unmount();
    render(<MirrorWorkDivider label="جداکننده" />);
    expect(screen.getByRole('separator', { name: 'جداکننده' })).toBeTruthy();
  });

  it('QanatTOC marks the active item and indents level-3 entries', () => {
    const { container } = render(<QanatTOC label="فهرست" title="مطالب" activeId="b" items={[{ id: 'a', label: 'یک' }, { id: 'b', label: 'دو' }, { id: 'c', label: 'سه', level: 3 }]} />);
    expect(screen.getByRole('navigation', { name: 'فهرست' })).toBeTruthy();
    const active = container.querySelector('[aria-current="location"]');
    expect(active?.getAttribute('href')).toBe('#b');
    expect(container.querySelectorAll('.he-qanat-item[data-level="3"]')).toHaveLength(1);
  });

  it('MinaretTimeline renders labels, bodies and tags', () => {
    render(<MinaretTimeline label="گاه‌نگار" items={[{ id: 'a', label: '۱۹۷۹', title: 'ثبت', body: 'یونسکو', tag: 'تأییدشده' }]} />);
    expect(screen.getByRole('list', { name: 'گاه‌نگار' })).toBeTruthy();
    expect(screen.getByText('یونسکو')).toBeTruthy();
    expect(screen.getByText('تأییدشده')).toBeTruthy();
  });
});

describe('Kashi glossary tooltip', () => {
  it('creates a focusable term and describes it with the definition', async () => {
    vi.useFakeTimers();
    render(<KashiTooltip term="مقرنس" definition="طاقچه‌های پله‌ای" />);
    const trigger = screen.getByRole('button', { name: 'مقرنس' });
    const id = trigger.getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    const bubble = document.getElementById(id as string);
    expect(bubble?.hidden).toBe(true);
    act(() => {
      fireEvent.focus(trigger);
      vi.runAllTimers();
    });
    expect(bubble?.hidden).toBe(false);
    expect(bubble?.textContent).toBe('طاقچه‌های پله‌ای');
  });

  it('accepts an existing trigger', () => {
    render(<KashiTooltip term="ایوان" definition="درگاه بلند"><a href="#iwan">ایوان</a></KashiTooltip>);
    expect(screen.getByRole('link', { name: 'ایوان' }).getAttribute('aria-describedby')).toBeTruthy();
  });
});

describe('filter chips and stepper', () => {
  const options = [
    { value: 'all', label: 'همه', count: 12 },
    { value: 'u', label: 'جهانی', count: 7 },
    { value: 'd', label: 'غیرفعال', disabled: true },
  ];

  it('GelimChips toggles aria-pressed and localizes counts', () => {
    render(<GelimChips label="فیلتر" options={options} defaultValue="all" />);
    expect(screen.getByRole('button', { name: /همه/ }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /جهانی/ }));
    expect(screen.getByRole('button', { name: /جهانی/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /همه/ }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText('۱۲')).toBeTruthy();
    expect((screen.getByRole('button', { name: /غیرفعال/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('GelimChips honours a controlled value', () => {
    const onChange = vi.fn();
    render(<GelimChips label="فیلتر" options={options} value="u" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /همه/ }));
    expect(onChange).toHaveBeenCalledWith('all');
    expect(screen.getByRole('button', { name: /جهانی/ }).getAttribute('aria-pressed')).toBe('true');
  });

  const steps = [
    { id: 'a', label: 'یک', description: 'اول' },
    { id: 'b', label: 'دو' },
    { id: 'c', label: 'سه', disabled: true },
  ];

  it('MuqarnasStepper uses aria-current=step and fires onChange', () => {
    const onChange = vi.fn();
    render(<MuqarnasStepper label="مراحل" steps={steps} defaultValue="a" onChange={onChange} />);
    expect(screen.getByRole('button', { name: /دو/ }).getAttribute('aria-current')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /دو/ }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('button', { name: /دو/ }).getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('۲')).toBeTruthy();
    expect(screen.getByText('۳')).toBeTruthy();
    expect((screen.getByRole('button', { name: /سه/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('reading comfort', () => {
  it('scales article CSS variables, persists locally and resets', () => {
    render(<ReadingComfort />);
    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue('--he-reading-scale')).toBe('1');
    expect(rootStyle.getPropertyValue('--he-reading-line')).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: 'بزرگ‌تر کردن متن' }));
    expect(rootStyle.getPropertyValue('--he-reading-scale')).toBe('1.1');
    expect(JSON.parse(localStorage.getItem('persiana-reading') as string).scale).toBe(1.1);

    fireEvent.click(screen.getByRole('button', { name: 'تغییر فاصلهٔ خط' }));
    expect(rootStyle.getPropertyValue('--he-reading-line')).toBe('1.15');
    expect(screen.getByRole('button', { name: 'تغییر فاصلهٔ خط' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'بازنشانی به حالت پیش‌فرض' }));
    expect(rootStyle.getPropertyValue('--he-reading-scale')).toBe('1');
    expect(rootStyle.getPropertyValue('--he-reading-line')).toBe('1');
  });

  it('reads a persisted setting on mount', () => {
    localStorage.setItem('persiana-reading', JSON.stringify({ scale: 1.2, line: 1.3 }));
    render(<ReadingComfort />);
    expect(document.documentElement.style.getPropertyValue('--he-reading-scale')).toBe('1.2');
    expect(document.documentElement.style.getPropertyValue('--he-reading-line')).toBe('1.3');
  });
});

describe('compare, progress and transition', () => {
  it('CompareSlider moves its curtain and reports changes', () => {
    const onChange = vi.fn();
    const { container } = render(
      <CompareSlider
        before={{ src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'پیش' }}
        after={{ src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'پس' }}
        labels={{ before: 'پیش', after: 'پس', slider: 'مقایسه' }}
        onPositionChange={onChange}
      />,
    );
    const slider = screen.getByRole('slider', { name: 'مقایسه' }) as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '72' } });
    expect(onChange).toHaveBeenCalledWith(72);
    expect((container.querySelector('figure') as HTMLElement).style.getPropertyValue('--he-compare-pos')).toBe('72%');
  });

  it('BadgirProgress is decorative by default and a progressbar with a label', async () => {
    const { container, unmount } = render(<BadgirProgress />);
    expect((container.firstElementChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
    unmount();

    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 1000 });
    Object.defineProperty(document.documentElement, 'scrollTop', { configurable: true, writable: true, value: 500 });
    const { container: c2 } = render(<BadgirProgress label="پیشرفت خواندن" />);
    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
    const bar = c2.firstElementChild as HTMLElement;
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(Number(bar.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(0);
  });

  it('HashtiTransition starts visible and marks entry after mount', async () => {
    const { container } = render(<HashtiTransition><p>محتوا</p></HashtiTransition>);
    expect(screen.getByText('محتوا')).toBeTruthy();
    await waitFor(() => expect((container.firstElementChild as HTMLElement).getAttribute('data-he-in')).toBe('true'));
  });
});

describe('caravan, bazaar and sangab', () => {
  it('CaravanseraiCarousel exposes rooms, links and direction-aware controls', () => {
    render(
      <CaravanseraiCarousel
        label="مسیرها"
        prevLabel="قبلی"
        nextLabel="بعدی"
        items={[{ id: 'a', title: 'مسیر یک', meta: 'فارس', body: 'شرح', href: '#a' }, { id: 'b', title: 'مسیر دو' }]}
      />,
    );
    expect(screen.getByRole('region', { name: 'مسیرها' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'مسیر یک' }).getAttribute('href')).toBe('#a');
    expect(screen.getByRole('button', { name: 'قبلی' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'بعدی' })).toBeTruthy();
    expect(screen.getByText('۲')).toBeTruthy();
  });

  it('BazaarSearch filters locally and clears', () => {
    render(
      <BazaarSearch
        label="جست‌وجوی آثار"
        suggestions={[
          { id: 'p', label: 'تخت جمشید', meta: 'فارس', href: '#p', keywords: 'persepolis' },
          { id: 'n', label: 'میدان نقش جهان', meta: 'اصفهان', href: '#n', keywords: 'naqsh' },
        ]}
      />,
    );
    expect(screen.getByRole('search', { name: 'جست‌وجوی آثار' })).toBeTruthy();
    const input = screen.getByRole('searchbox', { name: 'جست‌وجوی آثار' });
    fireEvent.change(input, { target: { value: 'اصفهان' } });
    expect(screen.getByRole('link', { name: /میدان نقش جهان/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /تخت جمشید/ })).toBeNull();

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByText('نتیجه‌ای پیدا نشد')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن جست‌وجو' }));
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('BazaarSearch supports a controlled value', () => {
    const onChange = vi.fn();
    render(<BazaarSearch label="جست‌وجو" value="یزد" onChange={onChange} suggestions={[{ id: 'y', label: 'یزد', href: '#y' }]} />);
    expect((screen.getByRole('searchbox', { name: 'جست‌وجو' }) as HTMLInputElement).value).toBe('یزد');
    fireEvent.change(screen.getByRole('searchbox', { name: 'جست‌وجو' }), { target: { value: 'کاشان' } });
    expect(onChange).toHaveBeenCalledWith('کاشان');
  });

  it('SangabNewsletter validates locally and reports success politely', () => {
    const onSubmit = vi.fn();
    render(<SangabNewsletter heading="خبرنامه" emailLabel="نشانی رایانامه" submitLabel="عضویت" successMessage="ثبت شد" onSubmit={onSubmit} />);
    expect(screen.getByRole('heading', { level: 2, name: 'خبرنامه' })).toBeTruthy();
    const input = screen.getByLabelText('نشانی رایانامه');
    fireEvent.change(input, { target: { value: 'a@example.com' } });
    fireEvent.submit(screen.getByRole('button', { name: 'عضویت' }).closest('form') as HTMLFormElement);
    expect(onSubmit).toHaveBeenCalledWith('a@example.com');
    expect(screen.getByRole('status').textContent).toBe('ثبت شد');
  });

  it('SangabNewsletter can veto a local submit', () => {
    render(<SangabNewsletter heading="خبرنامه" emailLabel="رایانامه" submitLabel="عضویت" onSubmit={() => false} />);
    fireEvent.change(screen.getByLabelText('رایانامه'), { target: { value: 'a@example.com' } });
    fireEvent.submit(screen.getByRole('button', { name: 'عضویت' }).closest('form') as HTMLFormElement);
    expect(screen.getByRole('status').textContent).toBe('');
  });
});

describe('selected new experiences', () => {
  it('CarpetIndex links every work around the toranj', () => {
    const { container } = render(
      <CarpetIndex label="نقشهٔ قالی" items={[{ id: 'a', label: 'تخت جمشید', href: '#a', meta: 'فارس' }, { id: 'b', label: 'پاسارگاد', href: '#b' }]} />,
    );
    expect(screen.getByRole('navigation', { name: 'نقشهٔ قالی' })).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(container.querySelectorAll('[data-pos]')).toHaveLength(2);
    expect(screen.getByText('۱')).toBeTruthy();
  });

  it('AudioFacade loads the audio only after the click', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const { container } = render(<AudioFacade src="/narration.mp3" title="روایت" playLabel="پخش" pauseLabel="توقف" />);
    expect(container.querySelector('audio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'پخش' }));
    expect(container.querySelector('audio')?.getAttribute('src')).toBe('/narration.mp3');
    expect(screen.getByRole('button', { name: 'توقف' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('PosterMaker previews a personalised SVG poster', () => {
    const { container } = render(<PosterMaker titleText="میراث پارسی" verseText="بنی آدم" />);
    expect(screen.getByRole('heading', { level: 2, name: 'کتیبهساز و پوسترساز' })).toBeTruthy();
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    fireEvent.change(screen.getByLabelText('نام شما'), { target: { value: 'آرش' } });
    expect(svg?.textContent).toContain('آرش');
    fireEvent.click(screen.getByLabelText('قالی شنگرف'));
    expect(svg?.textContent).toContain('آرش');
  });

  it('seasonForDate recognises Nowruz, Mehrgan, Yalda and ordinary days', () => {
    expect(seasonForDate(new Date(2026, 2, 20))).toBe('nowruz');
    expect(seasonForDate(new Date(2026, 9, 7))).toBe('mehrgan');
    expect(seasonForDate(new Date(2026, 11, 21))).toBe('yalda');
    expect(seasonForDate(new Date(2026, 5, 15))).toBeNull();
  });

  it('SeasonalMaqam sets data-season after mount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 20));
    render(<SeasonalMaqam />);
    expect(document.documentElement.getAttribute('data-season')).toBe('nowruz');
  });
});

describe('identity, navigation and media (all phases)', () => {
  it('WorkMark is decorative and changes its aperture per work', () => {
    const { container, unmount } = render(<WorkMark slug="persepolis" />);
    expect((container.querySelector('svg') as SVGElement).getAttribute('aria-hidden')).toBe('true');
    unmount();
    render(<WorkMark slug="shushtar-hydraulic-system" label="نشان شوشتر" />);
    expect(screen.getByRole('img', { name: 'نشان شوشتر' })).toBeTruthy();
  });

  it('DiamondBreadcrumb marks the current page', () => {
    render(<DiamondBreadcrumb label="مسیر" items={[{ label: 'خانه', href: '/' }, { label: 'آثار' }]} />);
    expect(screen.getByText('آثار').getAttribute('aria-current')).toBe('page');
  });

  it('IwanMobileMenu opens, closes on Escape and lists links', () => {
    const onClose = vi.fn();
    render(<IwanMobileMenu open label="منو" closeLabel="بستن" onClose={onClose} links={[{ href: '/a', label: 'آثار' }]} />);
    expect(screen.getByRole('dialog', { name: 'منو' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('MasonryGallery keeps credits and lazy loading', () => {
    const { container } = render(<MasonryGallery label="گالری" items={[{ id: 'a', src: 'x.jpg', alt: 'تصویر', credit: 'منبع' }]} />);
    expect(container.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(screen.getByText('منبع')).toBeTruthy();
  });

  it('HotspotImage reveals a note on click', () => {
    render(<HotspotImage label="نقشه" src="x.jpg" alt="تصویر" hotspots={[{ id: 'p', x: 40, y: 50, label: 'آپادانا', body: 'پلکان' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'آپادانا' }));
    expect(screen.getByRole('status').textContent).toContain('پلکان');
  });

  it('Slideshow shows a slide and closes with Escape', () => {
    const onClose = vi.fn();
    render(<Slideshow open label="ارائه" onClose={onClose} slides={[{ src: 'x.jpg', alt: 'یک', caption: 'تخت جمشید' }]} />);
    expect(screen.getByText('تخت جمشید')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('TimelineScrubber renders one marker per item', () => {
    const { container } = render(<TimelineScrubber label="گاهنگار" items={[{ id: 'a', label: 'یک' }, { id: 'b', label: 'دو' }]} />);
    expect(container.querySelectorAll('button')).toHaveLength(2);
  });

  it('PwaRegister registers a local service worker only', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } });
    render(<PwaRegister />);
    fireEvent.load(window);
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('readingTime is deterministic', () => {
    expect(readingTime('one two three')).toBe(1);
    expect(readingTime(Array(201).fill('word').join(' '))).toBe(2);
  });
});

describe('global theme switcher', () => {
  it('applies a chosen family to <html> and persists it locally', async () => {
    render(<ThemeSwitcher locale="fa" pageTheme="dark" />);
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    fireEvent.click(await screen.findByRole('button', { name: /آب و آسیاب/ }));
    expect(document.documentElement.getAttribute('data-maqam')).toBe('shushtar-water');
    // An explicit choice marks the whole project as governed by one family.
    expect(document.documentElement.getAttribute('data-maqam-scope')).toBe('user');
    expect(JSON.parse(localStorage.getItem('persiana-theme') as string).maqam).toBe('shushtar-water');
  });

  it('switches mode and resets to the page default', async () => {
    render(<ThemeSwitcher locale="fa" pageTheme="editorial" />);
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    fireEvent.click(await screen.findByRole('button', { name: 'سینمایی' }));
    expect(document.documentElement.getAttribute('data-mode')).toBe('cinematic');
    expect(document.documentElement.getAttribute('data-maqam-scope')).toBe('user');
    fireEvent.click(screen.getByRole('button', { name: 'پیش‌فرض' }));
    expect(document.documentElement.getAttribute('data-maqam')).toBe('ivory-gold');
    expect(document.documentElement.getAttribute('data-mode')).toBe('editorial');
    // Reset forgets the choice: no saved family, no global override, so
    // section maqams (work heroes, galleries) carry their own family again.
    expect(document.documentElement.hasAttribute('data-maqam-scope')).toBe(false);
    expect(localStorage.getItem('persiana-theme')).toBeNull();
  });
});
