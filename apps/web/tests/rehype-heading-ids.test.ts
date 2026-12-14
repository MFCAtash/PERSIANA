import { describe, expect, it } from 'vitest';
import { rehypeHeadingIds } from '../src/lib/content/rehype-heading-ids';

interface Node {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

describe('rehype heading ids', () => {
  it('numbers every heading in document order, across nesting', () => {
    const tree: Node = {
      type: 'root',
      children: [
        { type: 'element', tagName: 'h2', properties: {} },
        { type: 'element', tagName: 'p' },
        { type: 'element', tagName: 'div', children: [{ type: 'element', tagName: 'h3', properties: {} }] },
        { type: 'element', tagName: 'h2', properties: { id: 'stale' } },
      ],
    };
    rehypeHeadingIds()(tree);
    expect(tree.children?.[0]?.properties?.id).toBe('sec-1');
    expect(tree.children?.[2]?.children?.[0]?.properties?.id).toBe('sec-2');
    expect(tree.children?.[3]?.properties?.id).toBe('sec-3'); // an existing id is overwritten
  });

  it('leaves non-heading elements untouched and handles a heading with no properties', () => {
    const tree: Node = { type: 'root', children: [{ type: 'element', tagName: 'h4' }, { type: 'element', tagName: 'blockquote' }] };
    rehypeHeadingIds()(tree);
    expect(tree.children?.[0]?.properties?.id).toBe('sec-1');
    expect(tree.children?.[1]?.properties).toBeUndefined();
  });

  it('is a no-op on a node with no children', () => {
    expect(() => rehypeHeadingIds()({ type: 'root' })).not.toThrow();
  });
});
