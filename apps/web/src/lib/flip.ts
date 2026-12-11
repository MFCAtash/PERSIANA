/**
 * FLIP animation helper (First/Last/Invert/Play) — no dependency.
 * Wrap a DOM mutation (e.g. filter re-order, layout change) to animate
 * element movement. Respects prefers-reduced-motion.
 */

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * flipMove(container, mutate)
 * Captures current rects, applies `mutate`, then animates each child back.
 */
export function flipMove(container: HTMLElement, mutate: () => void, durationMs = 280): void {
  if (reduceMotion()) {
    mutate();
    return;
  }

  const children = Array.from(container.children) as HTMLElement[];
  const first = new Map<HTMLElement, DOMRect>();
  for (const el of children) first.set(el, el.getBoundingClientRect());

  mutate();

  // re-read layout after mutation
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  container.offsetHeight;

  for (const el of Array.from(container.children) as HTMLElement[]) {
    const start = first.get(el);
    const last = el.getBoundingClientRect();
    if (!start) continue;
    const dx = start.left - last.left;
    const dy = start.top - last.top;
    if (dx === 0 && dy === 0) continue;

    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: durationMs, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }
}
