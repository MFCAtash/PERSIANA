import { localizeDigits, type Locale } from '@persiana/shared-utils';

/**
 * Rehype plugin: prefixes every level-2 heading with the gold section number used by the Phase 4 `SectionNumber`
 * element (same markup: `<span class="ui-secnum" data-sig="section-number" aria-hidden="true">۰۱</span>`).
 *
 * - Runs AFTER rehype-slug, so heading ids (and therefore the ToC links built by `extractToc`) are unchanged.
 * - Only the first number carries `data-sig`: the page budget is "max 3 signature elements" (art direction §Signature budget).
 * - Pure and dependency-free (manual tree walk) so it can be unit-tested with plain objects.
 */
export interface SectionNumberOptions { locale: Locale; pad?: number }

interface HastText { type: 'text'; value: string }
interface HastElement { type: 'element'; tagName: string; properties: Record<string, unknown>; children: HastNode[] }
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] };
interface HastParent { children: HastNode[] }

const isElement = (n: HastNode): n is HastElement => n.type === 'element' && 'tagName' in n;

export function sectionNumberNode(n: number, locale: Locale, counted: boolean, pad = 2): HastElement {
  return {
    type: 'element',
    tagName: 'span',
    properties: { className: ['ui-secnum'], ...(counted ? { 'data-sig': 'section-number' } : {}), ariaHidden: 'true' },
    children: [{ type: 'text', value: localizeDigits(String(n).padStart(pad, '0'), locale) }],
  };
}

export function rehypeSectionNumbers(options: SectionNumberOptions) {
  return (tree: HastParent): void => {
    let n = 0;
    const walk = (node: HastParent): void => {
      for (const child of node.children) {
        if (isElement(child) && child.tagName === 'h2') {
          n += 1;
          child.children.unshift(sectionNumberNode(n, options.locale, n === 1, options.pad));
        } else if ('children' in child && Array.isArray(child.children)) {
          walk(child as HastParent);
        }
      }
    };
    walk(tree);
  };
}
