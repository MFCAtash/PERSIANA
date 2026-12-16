import { spanToPercent } from '@/lib/royal/span';

/**
 * A miniature reign bar placed on a king card: where this king's reign sits inside the
 * whole archive. The fill is positioned from the owner's own parsed dates, so it only
 * ever reflects the text already on the page — it invents nothing. Decorative
 * (`aria-hidden`): the reign is also written out beside it.
 */
export function RoyalReignBar({ start, end, min, max }: { start: number; end: number; min: number; max: number }) {
  const { left, width } = spanToPercent(start, end, min, max);
  if (width <= 0) return null;
  return (
    <span className="royal-reign-bar" dir="ltr" aria-hidden="true">
      <span className="royal-reign-fill" style={{ left: `${left}%`, width: `${width}%` }} />
    </span>
  );
}