import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { renderBody } from '@/lib/content/mdx';

describe('MDX body rendering', () => {
  it('renders literal-prop custom components and localizes the citation label', async () => {
    const tree = await renderBody(
      { locale: 'fa', format: 'mdx', source: 'متن <Cite n="2" />' },
      { citeLabel: (n) => `منبع ${n}` },
    );
    const html = renderToStaticMarkup(tree);
    expect(html).toContain('href="#src-2"');
    expect(html).toContain('aria-label="منبع ۲"');
  });

  it('keeps next-mdx-remote 6 JS-expression blocking enabled by default', async () => {
    const tree = await renderBody({ locale: 'en', format: 'mdx', source: 'safe {1 + 1} text' });
    const html = renderToStaticMarkup(tree);
    expect(html).toContain('safe');
    expect(html).toContain('text');
    expect(html).not.toContain('2');
  });

  it('fails the build instead of rendering a dead citation', async () => {
    const tree = await renderBody({ locale: 'en', format: 'mdx', source: 'ref <Cite n={2} />' });
    expect(() => renderToStaticMarkup(tree)).toThrow(/positive integer/);
  });

  it('compiles received .draft.md bodies as plain markdown', async () => {
    const tree = await renderBody({ locale: 'en', format: 'md', source: 'Plain <not-a-tag & text' });
    expect(renderToStaticMarkup(tree)).toContain('&lt;not-a-tag');
  });
});
