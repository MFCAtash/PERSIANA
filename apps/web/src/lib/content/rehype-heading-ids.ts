interface HastNode {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/**
 * Stable, ASCII, order-based heading ids (`sec-1`, `sec-2`, …).
 *
 * The ToC links must survive URL encoding: a Persian id becomes `%D8%B4…` in
 * `location.href`, so `href="#شناسنامه"` can never match the browser URL. An
 * order-based id is encoding-safe and language-independent. `extractToc` uses
 * exactly the same counter, so the ToC and the rendered headings stay in sync.
 */
export function rehypeHeadingIds() {
  return (tree: unknown) => {
    let n = 0;
    const walk = (node: HastNode) => {
      if (node.type === 'element' && node.tagName && /^h[1-6]$/.test(node.tagName)) {
        n += 1;
        node.properties = { ...node.properties, id: `sec-${n}` };
      }
      for (const child of node.children ?? []) walk(child);
    };
    walk(tree as HastNode);
  };
}
