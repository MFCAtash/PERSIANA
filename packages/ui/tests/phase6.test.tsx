// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { Timeline, VideoFacade } from '../src';

afterEach(cleanup);
const video = { src: '/v.mp4', poster: '/p.jpg', width: 1600, height: 900, title: 'تخت جمشید', playLabel: 'پخش ویدئو', captionsMissing: 'زیرنویس در دست تهیه', creditMissing: 'کردیت ثبت نشده' };

describe('Timeline', () => {
  it('is an ordered list with a name, labels and optional tags', () => {
    render(<Timeline label="سال ثبت" items={[{ id: 'a', label: '۱۹۷۹', title: 'تخت جمشید', tag: 'تأییدنشده' }, { id: 'b', label: '۲۰۰۴', title: 'بیستون', body: 'متن' }]} />);
    const list = screen.getByRole('list', { name: 'سال ثبت' });
    expect(list.tagName).toBe('OL');
    expect(list.querySelectorAll('li')).toHaveLength(2);
    expect(screen.getByText('تأییدنشده')).toBeTruthy();
  });
  it('is axe-clean', async () => {
    const { container } = render(<main><Timeline label="سال" items={[{ id: 'a', label: '۱', title: 'الف' }]} /></main>);
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('VideoFacade', () => {
  it('shows only the poster until clicked (no <video>, no source request)', () => {
    const { container } = render(<VideoFacade {...video} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/p.jpg');
    expect(screen.getByRole('button', { name: 'پخش ویدئو' })).toBeTruthy();
  });
  it('reserves its box before loading (aspect ratio from intrinsic size)', () => {
    const { container } = render(<VideoFacade {...video} />);
    expect((container.querySelector('.ui-video-box') as HTMLElement).style.aspectRatio).toBe('1600 / 900');
  });
  it('click swaps in a controlled <video> with the self-hosted source', () => {
    const { container } = render(<VideoFacade {...video} captionsSrc="/c.vtt" />);
    fireEvent.click(screen.getByRole('button', { name: 'پخش ویدئو' }));
    const v = container.querySelector('video')!;
    expect(v.hasAttribute('controls')).toBe(true);
    expect(v.querySelector('source')?.getAttribute('src')).toBe('/v.mp4');
    expect(v.querySelector('track')?.getAttribute('kind')).toBe('captions');
  });
  it('is honest about missing credit and captions', () => {
    render(<VideoFacade {...video} />);
    expect(screen.getByText('کردیت ثبت نشده')).toBeTruthy();
    expect(screen.getByText(/زیرنویس در دست تهیه/)).toBeTruthy();
  });
  it('is axe-clean before and after play', async () => {
    const { container } = render(<main><VideoFacade {...video} captionsSrc="/c.vtt" /></main>);
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map((v) => v.id);
    expect(await run()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'پخش ویدئو' }));
    expect(await run()).toEqual([]);
  });
});
