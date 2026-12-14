// @vitest-environment jsdom
import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_VARIANTS, VARIANT_KEY, setStoryVariant, useStoryVariants } from '../src/lib/stories/variant';

/**
 * The reactive half of the story-variant store: the hook re-renders on a same-tab choice
 * and on a cross-tab `storage` event (which also busts the cached snapshot), but ignores
 * unrelated storage keys.
 */
beforeEach(() => {
  window.localStorage.clear();
  for (const key of ['data-story-hero', 'data-story-card', 'data-story-layout']) document.documentElement.removeAttribute(key);
});

describe('useStoryVariants', () => {
  it('starts from the defaults and re-renders when a choice is made', () => {
    const { result, unmount } = renderHook(() => useStoryVariants());
    expect(result.current).toEqual(DEFAULT_VARIANTS);
    act(() => {
      setStoryVariant('layout', 'c');
    });
    expect(result.current.layout).toBe('c');
    unmount();
  });

  it('invalidates the cached snapshot on a cross-tab storage event', () => {
    const { result, unmount } = renderHook(() => useStoryVariants());
    window.localStorage.setItem(VARIANT_KEY, JSON.stringify({ hero: 'b', card: 'd', layout: 'a' }));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: VARIANT_KEY }));
    });
    expect(result.current).toEqual({ hero: 'b', card: 'd', layout: 'a' });

    // A storage event for another key must not reset the cached value.
    window.localStorage.setItem(VARIANT_KEY, JSON.stringify({ hero: 'c', card: 'a', layout: 'a' }));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    });
    expect(result.current.hero).toBe('b');
    unmount();
  });

  it('still applies a choice to the document when storage is blocked', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const next = setStoryVariant('card', 'd');
    setItem.mockRestore();
    expect(next.card).toBe('d');
    expect(document.documentElement.dataset.storyCard).toBe('d');
  });
});
