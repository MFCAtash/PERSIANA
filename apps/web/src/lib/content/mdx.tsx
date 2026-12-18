import 'server-only';
import type { ReactNode } from 'react';
import { compileMDX } from 'next-mdx-remote/rsc';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Accordion, AccordionItem, Cite, PullQuote } from '@persiana/ui/components/Editorial';
import remarkGfm from 'remark-gfm';
import { rehypeHeadingIds } from './rehype-heading-ids';
import { rehypeSectionNumbers } from './rehype-section-numbers';
import type { Body } from './types';

export interface RenderOptions {
  /** prefix every level-2 heading with the gold section number (work pages: a real sequence of sections) */
  sectionNumbers?: boolean;
  /** accessible name for <Cite n="k" />, e.g. (n) => `منبع ${n}`; receives the localized digit */
  citeLabel?: (n: string) => string;
}

/** Elements available inside .mdx bodies. Drafts (.draft.md) are plain markdown, so these only work once a text is promoted to .mdx. */
function mdxComponents(locale: Locale, citeLabel?: (n: string) => string) {
  return {
    table: (p: React.ComponentProps<'table'>) => (
      <div className="table-scroll">
        <table {...p} />
      </div>
    ),
    Cite: ({ n }: { n: number | string }) => {
      // next-mdx-remote 6 blocks JSX attribute expressions, so bodies must pass string literals
      // (`<Cite n="2" />`). Convert here and let <Cite> fail the build on a malformed value.
      const source = typeof n === 'number' ? n : Number(n);
      const shown = localizeDigits(String(source), locale);
      return <Cite n={source} display={shown} {...(citeLabel ? { label: citeLabel(shown) } : {})} />;
    },
    PullQuote,
    Accordion,
    AccordionItem,
  };
}

/**
 * Renders a body. `.draft.md` is compiled as plain markdown (format "md": a stray "<" or "{" in a received text
 * cannot break the build); `.mdx` files get full MDX. Frontmatter is already stripped by splitFrontmatter.
 */
export async function renderBody(body: Pick<Body, 'locale' | 'format' | 'source'>, options: RenderOptions = {}): Promise<ReactNode> {
  // stable ASCII ids first (encoding-safe ToC anchors), then the gold section number is prepended
  const rehypePlugins = options.sectionNumbers ? [rehypeHeadingIds, [rehypeSectionNumbers, { locale: body.locale }] as [typeof rehypeSectionNumbers, { locale: typeof body.locale }]] : [rehypeHeadingIds];
  const { content } = await compileMDX({
    source: body.source,
    components: mdxComponents(body.locale, options.citeLabel),
    options: {
      // Keep next-mdx-remote 6's default JS-expression blocking (GHSA-g4xw-jxrg-5f6m);
      // first-party bodies use literal props such as `<Cite n="2" />`.
      mdxOptions: { format: body.format, remarkPlugins: [remarkGfm], rehypePlugins },
    },
  });
  return content;
}
