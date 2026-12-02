import GithubSlugger from 'github-slugger';

export interface Heading { id: string; label: string }

/** Level-2 headings of a markdown body with the same ids rehype-slug produces. Code fences are skipped. */
export function extractToc(source: string): Heading[] {
  const slugger = new GithubSlugger();
  const out: Heading[] = [];
  let fence = false;
  for (const line of source.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const any = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!any) continue;
    const label = (any[2] ?? '').replace(/[*_`]/g, '').trim();
    const id = slugger.slug(label); // every heading consumes a slug so duplicates match rehype-slug
    if (any[1]!.length === 2) out.push({ id, label });
  }
  return out;
}

/** Removes the first level-1 heading (the page already has its own <h1>) and returns it as a subtitle. */
export function splitLeadHeading(source: string): { title: string | null; rest: string } {
  const m = /^\s*#\s+(.+?)\s*\n/.exec(source);
  if (!m) return { title: null, rest: source };
  return { title: m[1] ?? null, rest: source.slice(m[0].length) };
}
