import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  episodesOf,
  getCurated,
  getFeaturedStory,
  getLatest,
  getSeriesBySlug,
  getSeriesWithEpisodes,
  getStory,
  nextInSeries,
  relatedStories,
  seriesTitle,
  SERIES_BY_ID,
  STORIES,
} from '@/lib/stories/data';
import { formatPlaybackTime, formatStoryDate } from '@/lib/stories/format';
import {
  DEFAULT_SETTINGS,
  EMPTY_STATE,
  progressRatio,
  readStoryState,
  updateStoryState,
  useStoryState,
  writeStoryState,
  type StoryState,
} from '@/lib/stories/store';
import { DEFAULT_VARIANTS, readVariants, setStoryVariant } from '@/lib/stories/variant';
import {
  HERO_SHOWCASE_DEFAULTS,
  HERO_SHOWCASE_DEFAULT_IDS,
  HERO_SHOWCASE_IMAGES,
  resolveShowcaseImages,
  SHOWCASE_CANDIDATES,
} from '@/lib/stories/showcase';
import { showcaseReducer, type ShowcaseEngineState } from '@/components/stories/hero-showcase/useShowcaseEngine';
import { playbackRatio } from '@/components/stories/video-player/utils';

const storage = new Map<string, string>();
const events: Event[] = [];

const fakeWindow = {
  localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  },
  dispatchEvent: (event: Event) => {
    events.push(event);
    return true;
  },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

const fakeDocument = {
  documentElement: { dataset: {} as Record<string, string> },
};

beforeAll(() => {
  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('Stories catalogue', () => {
  it('contains the thirteen supplied films with unique slugs and complete media', () => {
    expect(STORIES).toHaveLength(13);
    expect(new Set(STORIES.map((story) => story.slug)).size).toBe(STORIES.length);
    for (const story of STORIES) {
      expect(story.src).toMatch(/^\/media\/stories\/videos\/.+\.mp4$/);
      expect(story.poster).toMatch(/^\/media\/stories\/posters\/.+\.jpg$/);
      expect(story.sprite).toMatch(/^\/media\/stories\/sprites\/.+\.jpg$/);
      expect(story.duration).toBeGreaterThan(0);
      expect(story.title.fa.length).toBeGreaterThan(0);
      expect(story.title.en.length).toBeGreaterThan(0);
      expect(story.description.fa.length).toBeGreaterThan(0);
      expect(story.description.en.length).toBeGreaterThan(0);
    }
  });

  it('looks stories up by slug and reports unknown slugs', () => {
    expect(getStory('persepolis-lamassu')?.title.en).toBe('The Lamassu of Persepolis');
    expect(getStory('missing')).toBeUndefined();
  });

  it('returns the editorial hero and curated order', () => {
    const hero = getFeaturedStory();
    expect(hero.featured).toBe(true);
    expect(hero.order).toBe(1);
    expect(getCurated().every((story) => story.featured)).toBe(true);
    expect(getCurated().map((story) => story.order)).toEqual([...getCurated().map((story) => story.order)].sort((a, b) => a - b));
  });

  it('sorts latest stories and honours the limit', () => {
    const latest = getLatest();
    expect(latest).toHaveLength(STORIES.length);
    expect(latest[0]!.publishedAt >= latest[1]!.publishedAt).toBe(true);
    expect(getLatest(3)).toHaveLength(3);
  });

  it('exposes series with ordered episodes', () => {
    const series = getSeriesWithEpisodes();
    expect(series.length).toBe(5);
    for (const entry of series) {
      expect(entry.episodes.length).toBeGreaterThan(0);
      expect(entry.episodes.every((episode) => episode.seriesId === entry.series.id)).toBe(true);
    }
    const pars = getSeriesBySlug('pars-bastan');
    expect(pars).toBeDefined();
    expect(SERIES_BY_ID.get(pars!.id)).toBe(pars);
    expect(seriesTitle(pars, 'fa')).toBe(pars!.title.fa);
    expect(seriesTitle(undefined, 'en')).toBe('');
  });

  it('finds the next episode inside a series', () => {
    const first = episodesOf('pars-bastan')[0]!;
    const second = nextInSeries(first);
    expect(second).toBeDefined();
    expect(second!.episodeNumber).toBe((first.episodeNumber ?? 1) + 1);
    const last = episodesOf('pars-bastan').at(-1)!;
    expect(nextInSeries(last)).toBeUndefined();
    expect(nextInSeries({ ...first, seriesId: undefined })).toBeUndefined();
    expect(episodesOf(undefined)).toEqual([]);
  });

  it('scores related stories without returning the current one', () => {
    const story = getStory('persepolis-lamassu')!;
    const related = relatedStories(story, 4);
    expect(related).toHaveLength(4);
    expect(related.some((entry) => entry.slug === story.slug)).toBe(false);
    expect(related[0]!.seriesId).toBe(story.seriesId);
  });
});

describe('Stories formatting', () => {
  it('formats playback time with locale digits', () => {
    expect(formatPlaybackTime(0, 'en')).toBe('0:00');
    expect(formatPlaybackTime(65, 'en')).toBe('1:05');
    expect(formatPlaybackTime(3661, 'en')).toBe('1:01:01');
    expect(formatPlaybackTime(Number.NaN, 'en')).toBe('0:00');
    expect(formatPlaybackTime(125, 'fa')).not.toBe('2:05');
  });

  it('formats a publication date in both calendars', () => {
    expect(formatStoryDate('2026-01-01T00:00:00.000Z', 'en')).toMatch(/2026/);
    expect(formatStoryDate('2026-01-01T00:00:00.000Z', 'fa').length).toBeGreaterThan(0);
  });
});

describe('Stories local store', () => {
  it('starts empty and round-trips a written state', () => {
    storage.clear();
    expect(readStoryState()).toEqual(EMPTY_STATE);
    const state: StoryState = {
      favorites: ['a'],
      progress: { a: { position: 10, duration: 100, updatedAt: 1, completed: false } },
      views: { a: { count: 2, lastAt: 1 } },
      settings: DEFAULT_SETTINGS,
    };
    writeStoryState(state);
    expect(JSON.parse(storage.get('persiana.story.v1')!)).toMatchObject({ favorites: ['a'] });
    expect(readStoryState()).toEqual(state);
    expect(events.length).toBeGreaterThan(0);
  });

  it('normalises unknown or malformed persisted data', () => {
    storage.set('persiana.story.v1', '{not json');
    expect(readStoryState()).toEqual(EMPTY_STATE);
    storage.set('persiana.story.v1', JSON.stringify({ favorites: ['ok', 3], settings: { volume: 4, rate: 3, autoNext: 0 } }));
    const state = readStoryState();
    expect(state.favorites).toEqual(['ok']);
    expect(state.settings.volume).toBe(1);
    expect(state.settings.rate).toBe(1);
    expect(state.settings.autoNext).toBe(false);
    expect(progressRatio(undefined)).toBe(0);
    expect(progressRatio({ position: 50, duration: 100, updatedAt: 0, completed: false })).toBe(0.5);
    expect(progressRatio({ position: 150, duration: 100, updatedAt: 0, completed: true })).toBe(1);
  });

  it('updates state through a callback', () => {
    storage.clear();
    writeStoryState({ ...EMPTY_STATE, views: {} });
    updateStoryState((current) => ({ ...current, favorites: [...current.favorites, 'b'] }));
    expect(readStoryState().favorites).toEqual(['b']);
  });

  it('exposes action callbacks that persist favourites, progress, views and settings', () => {
    storage.clear();
    writeStoryState({ ...EMPTY_STATE, favorites: [], progress: {}, views: {}, settings: { ...DEFAULT_SETTINGS } });

    let api: ReturnType<typeof useStoryState> | undefined;
    function Probe() {
      api = useStoryState();
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    expect(api).toBeDefined();

    api!.toggleFavorite('x');
    expect(api!.favorites).toBeDefined();
    api!.setProgress('x', 12, 60);
    expect(readStoryState().progress.x?.position).toBe(12);
    api!.setProgress('x', Number.NaN, 60);
    expect(readStoryState().progress.x?.position).toBe(12);
    api!.recordView('x');
    api!.recordView('x');
    expect(readStoryState().views.x?.count).toBe(2);
    api!.setSettings({ muted: true });
    expect(readStoryState().settings.muted).toBe(true);
    api!.clearProgress('x');
    expect(readStoryState().progress.x).toBeUndefined();
    api!.toggleFavorite('x');
    expect(readStoryState().favorites).not.toContain('x');
    api!.clearFavorites();
    expect(readStoryState().favorites).toEqual([]);
    api!.clearProgress();
    expect(readStoryState().progress).toEqual({});
  });
});

describe('Stories design variants', () => {
  it('reads the defaults and persists a selected variant', () => {
    storage.clear();
    expect(readVariants()).toEqual(DEFAULT_VARIANTS);
    const next = setStoryVariant('hero', 'c');
    expect(next.hero).toBe('c');
    expect(readVariants().hero).toBe('c');
    expect(fakeDocument.documentElement.dataset.storyHero).toBe('c');
    expect(readVariants().card).toBe('a');
  });

  it('ignores invalid stored choices', () => {
    storage.set('persiana.story.variant', JSON.stringify({ hero: 'z', card: 'z' }));
    // The cache is per-module; invalid JSON and validation both fall back to defaults.
    expect(['a', 'b', 'c']).toContain(readVariants().hero);
  });
});

describe('HeroShowcase data layer', () => {
  it('keeps every candidate id unique and fully addressable', () => {
    const ids = SHOWCASE_CANDIDATES.map((image) => image.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const image of SHOWCASE_CANDIDATES) {
      expect(image.src).toMatch(/^\/media\/.+\/.+-\d+\.jpg$/);
      expect(image.thumb).toMatch(/^\/media\/.+\/.+(?:-\d+|-thumb)\.jpg$/);
      expect(image.avifSet).toMatch(/\d+w/);
      expect(image.webpSet).toMatch(/\d+w/);
      expect(image.jpegSet).toMatch(/\d+w/);
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(image.alt.fa.length).toBeGreaterThan(0);
      expect(image.alt.en.length).toBeGreaterThan(0);
      expect(['stone', 'tile', 'water', 'night', 'forest']).toContain(image.chapter);
    }
  });

  it('resolves the default frame set in order', () => {
    expect(HERO_SHOWCASE_IMAGES).toHaveLength(HERO_SHOWCASE_DEFAULT_IDS.length);
    expect(HERO_SHOWCASE_IMAGES.length).toBeGreaterThanOrEqual(14);
    expect(HERO_SHOWCASE_IMAGES.map((image) => image.id)).toEqual([...HERO_SHOWCASE_DEFAULT_IDS]);
    expect(HERO_SHOWCASE_DEFAULTS.intervalMs).toBeGreaterThanOrEqual(3000);
    expect(HERO_SHOWCASE_DEFAULTS.tier).toBe('high');
  });

  it('drops unknown and duplicate ids without reordering', () => {
    const resolved = resolveShowcaseImages([
      'persepolis-sky',
      'missing-frame',
      'persepolis-sky',
      'naqsh-glass',
    ]);
    expect(resolved.map((image) => image.id)).toEqual(['persepolis-sky', 'naqsh-glass']);
    expect(resolveShowcaseImages([])).toEqual([]);
  });
});

describe('HeroShowcase engine reducer', () => {
  const base: ShowcaseEngineState = { index: 0, previous: null, ready: false, reasons: [] };

  it('advances and wraps around', () => {
    const once = showcaseReducer(
      { ...base, index: 2 },
      { type: 'next', count: 3 },
    );
    expect(once.index).toBe(0);
    expect(once.previous).toBe(2);
  });

  it('normalises negative and overflowing targets', () => {
    expect(showcaseReducer(base, { type: 'go', index: -1, count: 4 }).index).toBe(3);
    expect(showcaseReducer(base, { type: 'go', index: 9, count: 4 }).index).toBe(1);
    expect(showcaseReducer(base, { type: 'go', index: 0, count: 4 }).previous).toBeNull();
  });

  it('tracks pause reasons as an independent set', () => {
    let state = showcaseReducer(base, { type: 'pause', reason: 'hover' });
    state = showcaseReducer(state, { type: 'pause', reason: 'manual' });
    state = showcaseReducer(state, { type: 'pause', reason: 'hover' });
    expect(state.reasons).toEqual(['hover', 'manual']);
    state = showcaseReducer(state, { type: 'resume', reason: 'hover' });
    expect(state.reasons).toEqual(['manual']);
    expect(showcaseReducer(state, { type: 'ready' }).ready).toBe(true);
    expect(showcaseReducer(state, { type: 'next', count: 0 })).toBe(state);
  });
});

describe('Player timeline math', () => {
  it('maps real media time to a 0..1 left→right ratio', () => {
    expect(playbackRatio(0, 100)).toBe(0);
    expect(playbackRatio(25, 100)).toBe(0.25);
    expect(playbackRatio(50, 100)).toBe(0.5);
    expect(playbackRatio(75, 100)).toBe(0.75);
    expect(playbackRatio(100, 100)).toBe(1);
  });

  it('guards missing, zero, negative and non-finite durations', () => {
    expect(playbackRatio(10, 0)).toBe(0);
    expect(playbackRatio(10, Number.NaN)).toBe(0);
    expect(playbackRatio(10, Number.POSITIVE_INFINITY)).toBe(0);
    expect(playbackRatio(Number.NaN, 100)).toBe(0);
    expect(playbackRatio(Number.POSITIVE_INFINITY, 100)).toBe(0);
  });

  it('clamps out-of-range times instead of overflowing the track', () => {
    expect(playbackRatio(-5, 100)).toBe(0);
    expect(playbackRatio(150, 100)).toBe(1);
  });

  it('is monotonic in time (progress only moves one way)', () => {
    const samples = [0, 10, 30, 60, 99, 100].map((time) => playbackRatio(time, 100));
    for (let i = 1; i < samples.length; i += 1) {
      expect(samples[i]!).toBeGreaterThanOrEqual(samples[i - 1]!);
    }
  });
});
