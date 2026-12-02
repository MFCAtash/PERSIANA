import { cn, localizeDigits } from '@persiana/shared-utils';

/**
 * Gold two-digit section marker (۰۱ / 01). Use only where sections really are a sequence (work page's 14 sections). Decorative by default.
 * `counted={false}` leaves out the `data-sig` tag: a page with many numbers counts only the first against the
 * "max 3 signature elements per page" budget (docs/design/01-art-direction.md).
 */
export function SectionNumber({ n, locale = 'fa', pad = 2, decorative = true, counted = true, className }: { n: number; locale?: 'fa' | 'en'; pad?: number; decorative?: boolean; counted?: boolean; className?: string }) {
  const text = localizeDigits(String(Math.max(0, Math.floor(n))).padStart(pad, '0'), locale);
  return <span className={cn('ui-secnum', className)} data-sig={counted ? 'section-number' : undefined} aria-hidden={decorative ? 'true' : undefined}>{text}</span>;
}
