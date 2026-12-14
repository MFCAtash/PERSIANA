'use client';
import dynamic from 'next/dynamic';
import type { Locale } from '@persiana/shared-utils';
import type { ShowcaseImage } from '@/lib/stories/showcase';

/**
 * The showcase is a large, stateful slideshow below the fold. Its module is loaded after
 * hydration, so it is out of the home page's first-render JS; the placeholder holds the same
 * height so the sections beneath it do not jump in.
 */
const HomeShowcase = dynamic(() => import('./HomeShowcase').then((m) => m.HomeShowcase), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ minHeight: 'clamp(340px, 58vw, 640px)' }} />,
});

export function HomeShowcaseLazy({ images, locale }: { images: readonly ShowcaseImage[]; locale: Locale }) {
  return <HomeShowcase images={images} locale={locale} />;
}