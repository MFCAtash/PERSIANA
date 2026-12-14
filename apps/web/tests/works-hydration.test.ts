// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WORKS_PREHYDRATION_SCRIPT } from '../src/lib/works-hydration';

/**
 * The inline pre-hydration buffer on /works/ must capture the reader's first clicks and
 * keystrokes so the replayed handlers are exact, while leaving everything else (and the
 * rest of the page's own listeners) untouched.
 */
interface WorksWindow {
  __persianaWorksHydrated?: boolean;
  __persianaWorksPending?: { el: Element; type: string; value?: string }[];
}
const w = (): WorksWindow => window as unknown as WorksWindow;

const run = (): void => {
  new Function(WORKS_PREHYDRATION_SCRIPT)();
};

beforeEach(() => {
  delete w().__persianaWorksHydrated;
  delete w().__persianaWorksPending;
  document.body.innerHTML = '';
});

describe('works pre-hydration buffer', () => {
  it('records inputs and changes to the listing controls', () => {
    document.body.innerHTML = '<div data-works-browser><input id="works-q" value="تخت"><select data-select="province"></select></div>';
    run();
    const input = document.getElementById('works-q')!;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(w().__persianaWorksPending).toHaveLength(2);
    expect(w().__persianaWorksPending?.[0]).toMatchObject({ type: 'input', value: 'تخت' });
    expect(w().__persianaWorksPending?.[1]).toMatchObject({ type: 'change' });
  });

  it('ignores events outside the works browser', () => {
    document.body.innerHTML = '<input id="outside" value="x">';
    run();
    document.getElementById('outside')!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(w().__persianaWorksPending).toEqual([]);
  });

  it('stops a captured control click from reaching the rest of the page, and records it', () => {
    document.body.innerHTML = '<div data-works-browser><button data-facet="category" data-value="natural" id="b">طبیعی</button></div>';
    run();
    const bubble = vi.fn();
    document.addEventListener('click', bubble);
    document.getElementById('b')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(w().__persianaWorksPending?.[0]).toMatchObject({ type: 'click' });
    expect(bubble).not.toHaveBeenCalled();
    document.removeEventListener('click', bubble);
  });

  it('lets clicks on the cards and favourite buttons pass through untouched', () => {
    document.body.innerHTML = '<div data-works-browser><div class="cards"><a href="/fa/works/x/"><button class="ui-fav" id="heart"></button></a></div></div>';
    run();
    const bubble = vi.fn();
    document.addEventListener('click', bubble);
    document.getElementById('heart')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(bubble).toHaveBeenCalledTimes(1); // reached its own handler
    expect(w().__persianaWorksPending).toEqual([]);
    document.removeEventListener('click', bubble);
  });

  it('does nothing once the workspace is already hydrated', () => {
    document.body.innerHTML = '<div data-works-browser><input id="works-q" value="v"></div>';
    w().__persianaWorksHydrated = true;
    run();
    expect(w().__persianaWorksPending).toBeUndefined();
    document.getElementById('works-q')!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(w().__persianaWorksPending).toBeUndefined();
  });
});
