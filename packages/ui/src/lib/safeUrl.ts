/** Safe navigation helper for app-independent UI components. Never allows javascript:/data: or empty URLs. */
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function safeHref(href: string): string {
  const trimmed = href.trim();
  if (trimmed === '') return '#';
  // Site-relative or fragment links are safe and stay on the current origin.
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const url = new URL(trimmed, base);
    if (SAFE_PROTOCOLS.has(url.protocol)) return url.toString();
  } catch {
    /* fall through */
  }
  return '#';
}
