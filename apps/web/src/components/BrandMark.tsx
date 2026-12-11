/**
 * PERSIANA brand mark — the Faravahar (فروهر), the winged royal emblem of ancient
 * Iran, cut from the studio artwork on a slow sunburst. This is the brand's
 * signature mark, restored as the project logo (see docs/BRAND-DECISION.fa.md).
 *
 * Server component; the rays and bloom are pure CSS so the mark stays crisp at
 * every size and stops moving under `prefers-reduced-motion`.
 *
 * The wrapper (not the <img>) carries the size: header 96×46, hero seal 150 wide.
 * RTL-safe: the mark is centred and never depends on a physical side.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={className ? `brand-mark ${className}` : 'brand-mark'} aria-hidden="true">
      <span className="brand-mark-bloom" aria-hidden="true" />
      <span className="brand-mark-rays" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/persiana-faravahar.webp"
        alt=""
        width={880}
        height={412}
        decoding="async"
        aria-hidden="true"
      />
    </span>
  );
}
