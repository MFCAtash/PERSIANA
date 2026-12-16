import type { ComponentType } from 'react';

/**
 * Build-time stub for the two API islands. When `NEXT_PUBLIC_USE_API` is off, `next.config.ts`
 * aliases `@/components/ExploreMapLive` and `@/components/WorkFactsLive` to this module, so the
 * real components — and through them the API client and the live data loaders — never enter the
 * static bundle. The pages' `(await import(...)).X` therefore resolves to `undefined` and the
 * server-rendered map / facts are kept.
 *
 * TypeScript and ESLint never see this file for those imports (they resolve through tsconfig
 * paths), so the page-side types stay the real component types.
 */
export const ExploreMapLive: ComponentType<never> | undefined = undefined;
export const WorkFactsLive: ComponentType<never> | undefined = undefined;
