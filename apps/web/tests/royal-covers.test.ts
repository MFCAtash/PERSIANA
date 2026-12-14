import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadRoyalArchive } from '../src/lib/royal/load-core';

/**
 * Every image path stored in the royal archive must resolve to a file that is actually
 * committed under `apps/web/public`. The assets are not produced by `sync-assets` (only the
 * heritage works are), so a typo in a `src` would surface as a broken image at build time.
 */
const PUBLIC = new URL('../public/', import.meta.url);
const resolves = (src: string): boolean => fs.existsSync(new URL(src.replace(/^\//, ''), PUBLIC));

describe('royal imagery resolves to committed files', () => {
  const { kings, empires } = loadRoyalArchive();

  it('gives every government/dynasty a cover that exists in public/', () => {
    for (const empire of empires) {
      const cover = empire.meta.cover;
      expect(cover?.src, `${empire.slug} has no cover`).toBeTruthy();
      expect(cover?.alt_fa?.trim().length, `${empire.slug} cover has no alt text`).toBeGreaterThan(0);
      expect(resolves(cover!.src), `${empire.slug} cover missing: ${cover!.src}`).toBe(true);
    }
  });

  it('resolves every king cover that is declared', () => {
    for (const king of kings) {
      const cover = king.meta.cover;
      if (!cover?.src) continue; // a king may still use the designed monogram fallback
      expect(resolves(cover.src), `${king.slug} cover missing: ${cover.src}`).toBe(true);
      expect(cover.alt_fa?.trim().length, `${king.slug} cover has no alt text`).toBeGreaterThan(0);
    }
  });

  it('resolves every gallery image in both sections', () => {
    for (const record of [...kings, ...empires]) {
      for (const image of record.meta.gallery ?? []) {
        expect(image.src, `${record.slug} gallery item has no src`).toBeTruthy();
        expect(resolves(image.src), `${record.slug} gallery item missing: ${image.src}`).toBe(true);
        expect(image.alt_fa?.trim().length, `${record.slug} gallery item has no alt text`).toBeGreaterThan(0);
      }
    }
  });
});