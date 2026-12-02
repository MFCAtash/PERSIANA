/**
 * PERSIANA brand mark: the gold Faravahar cut from the supplied photograph, on a
 * slow sunburst. Server component; the rays and bloom are pure CSS so the mark
 * stays crisp at every size and stops moving under `prefers-reduced-motion`.
 *
 * The wrapper (not the <img>) carries the size: header 96×46, hero seal 150 wide.
 * RTL-safe: the mark is centred and never depends on a physical side.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={className ? `brand-mark ${className}` : 'brand-mark'}>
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
