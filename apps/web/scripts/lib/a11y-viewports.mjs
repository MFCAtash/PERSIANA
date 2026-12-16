/**
 * Viewport definitions and parsing for the full-impact a11y audit (`apps/web/scripts/a11y-audit.mjs`).
 *
 * Pure and dependency-free: the audit tool and the tests below use the same names, so a typo in a
 * `--viewports=` argument fails the test, not the audit run.
 */
export const VIEWPORTS = {
  /** Phone-like, smallest: text is the tightest, so axe flags overflow/layout debt here. */
  mobile: { width: 390, height: 844 },
  /** Tablet: the middle ground between phone and desktop. */
  tablet: { width: 768, height: 1024 },
  /** Desktop: the default context the site is designed against. */
  desktop: { width: 1280, height: 800 },
};

export const DEFAULT_VIEWPORTS = ['mobile', 'tablet', 'desktop'];

const known = new Set(Object.keys(VIEWPORTS));

/**
 * Parse a comma-separated viewport spec (e.g. "mobile,desktop") into viewport names.
 * Unknown names throw (fail loudly, like the rest of the audit); no argument gives all defaults.
 */
export function parseViewports(spec) {
  if (spec === undefined || spec === null || spec === '') return [...DEFAULT_VIEWPORTS];
  const names = String(spec).split(',').map((s) => s.trim()).filter(Boolean);
  if (!names.length) throw new Error('no viewport given');
  for (const name of names) {
    if (!known.has(name)) throw new Error(`unknown viewport: ${name} (known: ${[...known].join(', ')})`);
  }
  return names;
}
