/** Pure helpers for the responsive image manifest written by scripts/lib/images.mjs. */
export interface Variant { w: number; src: string; bytes: number }
export interface ManifestEntry {
  width: number;
  height: number;
  blur: string;
  variants: { avif: Variant[]; webp: Variant[]; jpeg: Variant[] };
}
export type Manifest = Record<string, ManifestEntry>;

/** The AVIF/WebP/JPEG srcsets and blur placeholder a `<picture>` needs (no intrinsic size — the image object keeps that). */
export interface ResponsiveSources {
  avif: string;
  webp: string;
  jpeg: string;
  blur: string;
}

export interface PictureData {
  avif: string;
  webp: string;
  jpeg: string;
  /** largest JPEG: the <img src> for browsers without <picture> support and for crawlers */
  fallback: string;
  width: number;
  height: number;
  blur: string;
}

const srcset = (base: string, vs: Variant[]): string => [...vs].sort((a, b) => a.w - b.w).map((v) => `${base}/${v.src} ${v.w}w`).join(', ');

/** @param base public URL of the work's media folder, e.g. /media/persepolis */
export function pictureData(entry: ManifestEntry, base: string): PictureData {
  const jpegs = [...entry.variants.jpeg].sort((a, b) => a.w - b.w);
  const largest = jpegs[jpegs.length - 1];
  if (!largest) throw new Error('manifest entry has no JPEG variant');
  return {
    avif: srcset(base, entry.variants.avif),
    webp: srcset(base, entry.variants.webp),
    jpeg: srcset(base, entry.variants.jpeg),
    fallback: `${base}/${largest.src}`,
    width: entry.width,
    height: entry.height,
    blur: entry.blur,
  };
}

/**
 * Responsive srcsets for one manifest entry, optionally trimmed to variants no
 * wider than `maxWidth` (e.g. the header mega-menu's ~120 px thumbnails only
 * need the 240/480 candidates — serialising the 1600 px ladder into every
 * page's RSC payload is wasted HTML).
 */
export function responsiveFromEntry(entry: ManifestEntry | undefined, base: string, maxWidth = Infinity): ResponsiveSources | undefined {
  if (!entry) return undefined;
  try {
    const pick = (vs: Variant[]): Variant[] => {
      const sorted = [...vs].sort((a, b) => a.w - b.w);
      if (maxWidth === Infinity) return sorted;
      const fit = sorted.filter((v) => v.w <= maxWidth);
      return fit.length > 0 ? fit : sorted.slice(0, 1);
    };
    const avif = pick(entry.variants.avif);
    const webp = pick(entry.variants.webp);
    const jpeg = pick(entry.variants.jpeg);
    if (jpeg.length === 0) return undefined;
    return {
      avif: srcset(base, avif),
      webp: srcset(base, webp),
      jpeg: srcset(base, jpeg),
      blur: entry.blur,
    };
  } catch {
    return undefined;
  }
}

/**
 * Builds the responsive sources for one image from a manifest entry, or
 * `undefined` when the manifest/file is absent (the media pipeline has not run).
 * Pure: callers do the filesystem lookup, which keeps this unit-testable.
 */
export function responsiveFrom(manifest: Manifest | null | undefined, fileName: string, base: string): ResponsiveSources | undefined {
  return responsiveFromEntry(manifest?.[fileName], base);
}
