// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { clearPendingInteractions, readPendingInteractions, type PendingInteraction } from '../src/lib/works-boot';

/**
 * The island bootstraps from the buffer the inline pre-hydration script fills. These tests pin the
 * translation from recorded DOM events to a starting ListingState, and the precedence rules that
 * keep a shared `?q=` link authoritative over a stray keystroke.
 */
interface WorksWindow { __persianaWorksPending?: PendingInteraction[]; __persianaWorksHydrated?: boolean }
const w = (): WorksWindow => window as unknown as WorksWindow;

beforeEach(() => {
  delete w().__persianaWorksPending;
  delete w().__persianaWorksHydrated;
  document.body.innerHTML = '';
});

const inBrowser = (html: string): void => { document.body.innerHTML = `<div data-works-browser>${html}</div>`; };

describe('readPendingInteractions', () => {
  it('folds facet clicks, selects and the search box into state', () => {
    inBrowser('<button data-facet="category" data-value="natural"></button><button data-facet="era" data-value="ancient"></button><button data-facet="unesco"></button><select data-select="province"><option value="fars" selected>fars</option></select><select data-select="sort"><option value="year" selected>year</option></select><input id="works-q" value="تخت" />');
    const [cat, era, unesco, prov, sort, q] = Array.from(document.querySelectorAll<HTMLElement>('button, select, input'));
    w().__persianaWorksPending = [
      { el: cat!, type: 'click' },
      { el: era!, type: 'click' },
      { el: unesco!, type: 'click' },
      { el: prov!, type: 'change' },
      { el: sort!, type: 'change' },
      { el: q!, type: 'input' },
    ];

    expect(readPendingInteractions('')).toEqual({ category: 'natural', era: 'ancient', unesco: true, province: 'fars', sort: 'year', q: 'تخت' });
  });

  it('accepts an `input` event on a select (a selection made before the change event)', () => {
    inBrowser('<select data-select="period"><option value="sasanian" selected>sasanian</option></select>');
    const sel = document.querySelector('select')!;
    w().__persianaWorksPending = [{ el: sel, type: 'input' }];

    expect(readPendingInteractions('')).toEqual({ period: 'sasanian' });
  });

  it('lets a shared ?q= link win over a buffered keystroke, but keeps other facets', () => {
    inBrowser('<button data-facet="type" data-value="serial"></button><input id="works-q" value="typed" />');
    const [type, q] = Array.from(document.querySelectorAll<HTMLElement>('button, input'));
    w().__persianaWorksPending = [{ el: type!, type: 'click' }, { el: q!, type: 'input' }];

    expect(readPendingInteractions('?q=shared')).toEqual({ type: 'serial' });
  });

  it('folds a near-me facet click into state', () => {
    inBrowser('<button data-facet="near"></button>');
    const near = document.querySelector('button')!;
    w().__persianaWorksPending = [{ el: near, type: 'click' }];

    expect(readPendingInteractions('')).toEqual({ near: true });
  });

  it('drops records whose element is no longer attached', () => {
    inBrowser('<button data-facet="category" data-value="cultural"></button>');
    const cat = document.querySelector('button')!;
    cat.remove();
    w().__persianaWorksPending = [{ el: cat, type: 'click' }];

    expect(readPendingInteractions('')).toEqual({});
  });

  it('keeps the search box value even after the static input is detached', () => {
    // The island replaces the static `#works-q` with its own controlled input. The value snapshotted
    // with the keystroke must survive that, so a late read still returns the typed query.
    inBrowser('<input id="works-q" value="زززززز" />');
    const q = document.getElementById('works-q')!;
    w().__persianaWorksPending = [{ el: q, type: 'input', value: 'زززززز' }];
    q.remove();

    expect(readPendingInteractions('')).toEqual({ q: 'زززززز' });
  });

  it('is idempotent; clearPendingInteractions consumes the buffer', () => {
    inBrowser('<button data-facet="category" data-value="natural"></button>');
    const cat = document.querySelector('button')!;
    w().__persianaWorksPending = [{ el: cat, type: 'click' }];

    // Non-destructive: the island reads it more than once (first render + post-mount reconcile).
    expect(readPendingInteractions('')).toEqual({ category: 'natural' });
    expect(readPendingInteractions('')).toEqual({ category: 'natural' });
    expect(w().__persianaWorksPending).toHaveLength(1);

    clearPendingInteractions();
    expect(w().__persianaWorksPending).toEqual([]);
    expect(w().__persianaWorksHydrated).toBe(true);
    expect(readPendingInteractions('')).toEqual({});
  });
});
