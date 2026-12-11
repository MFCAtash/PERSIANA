import { createElement, type ComponentProps } from 'react';
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

const navigation = createNavigation(routing);

export const { redirect, usePathname, useRouter, getPathname } = navigation;

/**
 * Static export (`output: 'export'`) does not write the RSC prefetch payloads, so the
 * default viewport prefetch only produces 404s in the browser console. Clicking a link
 * still navigates instantly; re-enable prefetch once the export ships those payloads.
 */
export function Link(props: ComponentProps<typeof navigation.Link>) {
  return createElement(navigation.Link, { ...props, prefetch: false });
}
