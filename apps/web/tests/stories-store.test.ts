// @vitest-environment jsdom
import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_STATE, STORY_STATE_KEY, readStoryState, useStoryState, writeStoryState } from '../src/lib/stories/store';

/**
 * The personalisation store must keep working when it is mounted (same-tab writes and
 * cross-tab `storage` events re-render) and must degrade to memory when a browser blocks
 * localStorage instead of throwing into the UI.
 */
beforeEach(() => {
  window.localStorage.clear();
});

describe('story state store', () => {
  it('re-renders on a same-tab write and on storage events', () => {
    writeStoryState({ ...EMPTY_STATE, favorites: [] });
    const { result, unmount } = renderHook(() => useStoryState());
    expect(result.current.favorites.size).toBe(0);

    act(() => {
      writeStoryState({ ...EMPTY_STATE, favorites: ['a'] });
    });
    expect(result.current.favorites.has('a')).toBe(true);

    // A storage event for this key (or a full clear, key = null) invalidates the cache; an
    // unrelated key is ignored, which all must not throw.
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORY_STATE_KEY }));
    });
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }));
    });
    expect(result.current.favorites.has('a')).toBe(true);
    unmount();
  });

  it('falls back to the empty state when storage holds a non-object', () => {
    window.localStorage.setItem(STORY_STATE_KEY, 'null');
    expect(readStoryState()).toEqual(EMPTY_STATE);
  });

  it('falls back to memory when reading storage is blocked', async () => {
    vi.resetModules();
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const store = await import('../src/lib/stories/store');
    expect(store.readStoryState()).toEqual(store.EMPTY_STATE);
    getItem.mockRestore();
  });

  it('falls back to memory when writing storage is blocked', async () => {
    vi.resetModules();
    const store = await import('../src/lib/stories/store');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    store.writeStoryState({ ...store.EMPTY_STATE, favorites: ['z'] });
    setItem.mockRestore();
    expect(store.readStoryState().favorites).toEqual(['z']);
  });
});
