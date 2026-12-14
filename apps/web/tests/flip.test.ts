// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flipMove } from '../src/lib/flip';

const rect = (left: number, top: number): DOMRect =>
  ({ left, top, right: left, bottom: top, width: 0, height: 0, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

const animate = vi.fn();
(HTMLElement.prototype as unknown as { animate: unknown }).animate = animate;

const media = (matches: boolean) => () => ({ matches, media: '', onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false });

beforeEach(() => animate.mockClear());
afterEach(() => vi.unstubAllGlobals());

describe('flipMove', () => {
  it('applies the mutation directly under prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', media(true));
    const container = document.createElement('div');
    let ran = false;
    flipMove(container, () => { ran = true; });
    expect(ran).toBe(true);
    expect(animate).not.toHaveBeenCalled();
  });

  it('animates only the children that moved, over the requested duration', () => {
    vi.stubGlobal('matchMedia', media(false));
    const container = document.createElement('div');
    const moving = document.createElement('div');
    const still = document.createElement('div');
    container.append(moving, still);
    let mutated = false;
    moving.getBoundingClientRect = () => (mutated ? rect(10, 0) : rect(0, 0));
    still.getBoundingClientRect = () => rect(5, 5);

    flipMove(container, () => { mutated = true; }, 500);

    expect(animate).toHaveBeenCalledTimes(1);
    const [frames, options] = animate.mock.calls[0] as [unknown, { duration: number }];
    expect(frames).toEqual([{ transform: 'translate(-10px, 0px)' }, { transform: 'translate(0, 0)' }]);
    expect(options.duration).toBe(500);
  });

  it('skips a child that only appears during the mutation', () => {
    vi.stubGlobal('matchMedia', media(false));
    const container = document.createElement('div');
    const still = document.createElement('div');
    still.getBoundingClientRect = () => rect(0, 0);
    container.append(still);
    flipMove(container, () => container.append(document.createElement('div')));
    expect(animate).not.toHaveBeenCalled();
  });
});
