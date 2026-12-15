/**
 * PERSIANA brand mark — the Faravahar (فروهر), the winged royal emblem of ancient
 * Iran, cut from the studio artwork on a slow sunburst. This is the brand's
 * signature mark, restored as the project logo (see docs/BRAND-DECISION.fa.md).
 *
 * Server component; the rays and bloom are pure CSS so the mark stays crisp at
 * every size. The sunburst is painted once and held still — the old perpetual
 * rotation re-rastered its gradient every frame and cost ~500 ms of main-thread
 * time on the home page (see `haft-eghlim.css`).
 *
 * The wrapper (not the <img>) carries the size: header 96×46, hero seal 150 wide.
 * RTL-safe: the mark is centred and never depends on a physical side.
 *
 * The emblem is drawn at most 192 px wide (the design-page stage), so shipping
 * the 880 px source to a 96 px header wasted ~80 KB — and React hoists this
 * `<img>` into a `<link rel="preload" as="image">` on the homepage, so that
 * weight sat on the LCP critical path. `build-brand-mark.mjs` emits 240/480 px
 * WebP renditions and the `srcSet`/`sizes` pair lets the browser pick the
 * smallest sufficient one; the 880 px original stays as the 3×/4× source and
 * the no-`srcSet` fallback.
 */
export function BrandMark({ className, sizes = '(min-width: 1024px) 112px, 78px' }: { className?: string; sizes?: string }) {
  return (
    <span className={className ? `brand-mark ${className}` : 'brand-mark'} aria-hidden="true">
      <span className="brand-mark-bloom" aria-hidden="true" />
      <span className="brand-mark-rays" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/persiana-faravahar.webp"
        srcSet="/logo/persiana-faravahar-240.webp 240w, /logo/persiana-faravahar-480.webp 480w, /logo/persiana-faravahar.webp 880w"
        sizes={sizes}
        alt=""
        width={880}
        height={412}
        decoding="async"
        aria-hidden="true"
      />
    </span>
  );
}
