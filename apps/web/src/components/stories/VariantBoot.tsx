'use client';

import { useEffect } from 'react';
import { applyVariants, readVariants, VARIANT_EVENT, type StoryVariants } from '@/lib/stories/variant';

/** Applies the visitor's chosen design variant to <html> before the styles settle. */
export function VariantBoot() {
  useEffect(() => {
    applyVariants(readVariants());
    const onVariant = (event: Event) => {
      const detail = (event as CustomEvent<StoryVariants>).detail;
      if (detail) applyVariants(detail);
    };
    window.addEventListener(VARIANT_EVENT, onVariant);
    return () => window.removeEventListener(VARIANT_EVENT, onVariant);
  }, []);
  return null;
}
