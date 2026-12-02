import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { marked } from 'marked';
import GithubSlugger from './github-slugger';

/**
 * Offline stand-in for next-mdx-remote/rsc: renders markdown with `marked`, adds heading ids (like rehype-slug), applies the `table`
 * wrapper and the `h2` component from the real components map (so SectionNumber markup is the real one).
 */
export async function compileMDX({ source, components }: { source: string; components?: Record<string, any>; options?: unknown }) {
  const slugger = new GithubSlugger();
  let html = marked.parse(source, { async: false, gfm: true }) as string;
  html = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_m, l, inner) => {
    const id = slugger.slug(String(inner).replace(/<[^>]+>/g, '').trim());
    if (l === '2' && components?.h2) {
      const el = components.h2({ id, children: createElement('span', { dangerouslySetInnerHTML: { __html: inner } }) });
      return renderToStaticMarkup(el);
    }
    return `<h${l} id="${id}">${inner}</h${l}>`;
  });
  html = html.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>');
  return { content: <div dangerouslySetInnerHTML={{ __html: html }} /> };
}
