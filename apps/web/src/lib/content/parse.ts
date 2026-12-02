import { parse as parseYaml } from 'yaml';

export interface SplitDoc {
  /** raw frontmatter object (unvalidated) or null when the file has none */
  data: unknown;
  /** markdown/MDX body without the frontmatter block */
  body: string;
}

/** Splits `---\nyaml\n---\nbody`. Tolerates BOM and CRLF. */
export function splitFrontmatter(source: string): SplitDoc {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { data: null, body: text };
  return { data: parseYaml(m[1] ?? ''), body: text.slice(m[0].length) };
}

export function parseYamlFile(source: string): unknown {
  return parseYaml(source.replace(/^\uFEFF/, ''));
}
