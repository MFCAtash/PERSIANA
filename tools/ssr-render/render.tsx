/**
 * Offline visual-review harness (roadmap 5.16): renders the REAL page components of apps/web to static HTML with React's `prerender`,
 * using small stand-ins for next-intl / next-mdx-remote (./stubs), then bundles the real CSS into site.css.
 * What it proves: server-rendered markup + layout + CSS. What it cannot: client behaviour (effects, events), the Next router, real MDX.
 *   cd <repo> && node --import tsx --import ./tools/ssr-render/css-register.mjs tools/ssr-render/render.tsx <outDir>
 * Needs: react, react-dom, tsx, marked, yaml, zod (zod/yaml are repo dependencies; marked only for this tool).
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { prerender } from 'react-dom/static';
import { state } from './stubs/state';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const web = join(repo, 'apps/web');
const out = resolve(process.argv[2] ?? join(repo, 'docs/phase-5/ssr-site'));
process.chdir(web); // content loader resolves paths from here

const app = join(web, 'src/app/[locale]');
const routes = JSON.parse(readFileSync(join(web, 'src/lib/routes.json'), 'utf8')) as { path: string; theme: 'dark' | 'editorial' }[];
const works = ['persepolis', 'hyrcanian-forests', 'bisotun'];
const PAGES = [
  ...routes.map((r) => ({ path: r.path, group: r.theme === 'dark' ? '(dark)' : '(editorial)', file: join(r.path === '/' ? '' : r.path.replace(/^\/|\/$/g, '')), params: {} as Record<string, string> })),
  ...works.map((slug) => ({ path: `/works/${slug}/`, group: '(editorial)', file: 'works/[slug]', params: { slug } })),
];

async function toHtml(el: React.ReactElement): Promise<string> {
  const { prelude } = await prerender(el);
  const chunks: Buffer[] = [];
  const reader = prelude.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(Buffer.from(value)); }
  return Buffer.concat(chunks).toString('utf8');
}

const results: { url: string; ok: boolean; error?: string }[] = [];
for (const locale of ['fa', 'en'] as const) {
  for (const p of PAGES) {
    state.locale = locale; state.path = p.path;
    const url = `/${locale}${p.path}`;
    try {
      const layout = (await import(pathToFileURL(join(app, p.group, 'layout.tsx')).href)).default;
      const page = (await import(pathToFileURL(join(app, p.group, p.file, 'page.tsx')).href)).default;
      const params = Promise.resolve({ locale, ...p.params });
      let html = await toHtml(createElement(layout, { params, children: createElement(page, { params }) }));
      // Next.js adds the charset and viewport meta itself; the stand-in renderer must do it too or the text is mis-decoded
      html = `<!DOCTYPE html>${html}`.replace('<head>', '<head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>').replace('</head>', '<link rel="stylesheet" href="/site.css"></head>');
      const file = join(out, locale, p.path, 'index.html');
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);
      results.push({ url, ok: true });
    } catch (e) {
      results.push({ url, ok: false, error: String((e as Error).stack ?? e).split('\n').slice(0, 4).join(' | ') });
    }
  }
}

mkdirSync(out, { recursive: true });
// CSS exactly as the layouts import it: tokens, ui, components, globals (Tailwind utilities are not used by the pages above)
const css = [
  join(repo, 'packages/design-tokens/dist/tokens.css'),
  join(repo, 'packages/ui/src/styles/ui.css'),
  join(repo, 'packages/ui/src/styles/components.css'),
  join(web, 'src/app/globals.css'),
].map((f) => readFileSync(f, 'utf8').replace(/^@tailwind.*$/gm, '')).join('\n');
writeFileSync(join(out, 'site.css'), css);
writeFileSync(join(out, 'render-results.json'), JSON.stringify(results, null, 1));
const bad = results.filter((r) => !r.ok);
console.log(`${results.length - bad.length}/${results.length} pages rendered → ${out}`);
for (const b of bad) console.log(`  ✘ ${b.url}: ${b.error}`);
process.exit(bad.length ? 1 : 0);
