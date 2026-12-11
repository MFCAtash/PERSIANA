import { BrandMark } from './BrandMark';

/**
 * Faravahar divider: a hairline rule split around the brand mark (the Faravahar)
 * used on hero and section breaks. Pure geometry + `currentColor`, no raster.
 * The `.he-iwanp-divider*` class hooks are historical (they predate the mark's
 * return to the Faravahar) and are kept so no generated CSS has to change.
 */
export function FaravaharDivider() {
  return (
    <div className="he-iwanp-divider" aria-hidden="true">
      <span className="he-iwanp-divider-rule" />
      <span className="he-iwanp-divider-mark">
        <BrandMark />
      </span>
      <span className="he-iwanp-divider-rule" />
    </div>
  );
}
