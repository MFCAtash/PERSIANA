import { describe, expect, it } from 'vitest';
import {
  STORY_POSTER_HEIGHT,
  STORY_POSTER_WIDTH,
  STORY_POSTER_WIDTHS,
  posterVariant,
  storyPoster,
} from '../src/lib/stories/posters';

describe('story poster srcset helpers', () => {
  it('builds responsive AVIF, WebP and JPEG sources for a committed poster', () => {
    const image = storyPoster('/media/stories/posters/cyrus.jpg');
    expect(image.src).toBe('/media/stories/posters/cyrus.jpg');
    expect(image.width).toBe(STORY_POSTER_WIDTH);
    expect(image.height).toBe(STORY_POSTER_HEIGHT);
    expect(image.sources?.avif).toBe(
      [240, 480, 720, 960, 1080, 1280]
        .map((w) => `/media/stories/posters/cyrus-${w}.avif ${w}w`)
        .join(', '),
    );
    expect(image.sources?.webp).toContain('/media/stories/posters/cyrus-720.webp 720w');
    expect(image.sources?.jpeg).toContain('/media/stories/posters/cyrus-1280.jpg 1280w');
    expect(image.sources?.blur).toBe('');
    expect(STORY_POSTER_WIDTHS).toEqual([240, 480, 720, 960, 1080, 1280]);
  });

  it('accepts .jpeg case-insensitively without changing the fallback src', () => {
    const image = storyPoster('/media/stories/posters/Nowruz.JPEG');
    expect(image.src).toBe('/media/stories/posters/Nowruz.JPEG');
    expect(image.sources?.avif).toContain('/media/stories/posters/Nowruz-240.avif 240w');
    expect(image.sources?.jpeg).toContain('/media/stories/posters/Nowruz-1280.jpg 1280w');
  });

  it('falls back to the original URL for artwork outside the poster folder', () => {
    for (const poster of ['/media/stories/other.jpg', '/media/stories/posters/nested/cyrus.jpg', '/media/stories/posters/cyrus.png', '']) {
      const image = storyPoster(poster);
      expect(image.src).toBe(poster);
      expect(image.sources).toBeUndefined();
      expect(image.width).toBe(1280);
      expect(image.height).toBe(720);
      expect(posterVariant(poster, 720, 'avif')).toBe(poster);
    }
  });

  it('names a fixed-width poster variant with the requested format', () => {
    expect(posterVariant('/media/stories/posters/cyrus.jpg', 960, 'avif')).toBe('/media/stories/posters/cyrus-960.avif');
    expect(posterVariant('/media/stories/posters/cyrus.jpeg', 480, 'webp')).toBe('/media/stories/posters/cyrus-480.webp');
    expect(posterVariant('/media/stories/posters/cyrus.jpg', 720)).toBe('/media/stories/posters/cyrus-720.jpg');
  });
});
