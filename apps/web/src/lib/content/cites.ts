/**
 * Inline citations in .mdx bodies: <Cite n={2} /> points at the 2nd entry of the frontmatter `sources` list.
 * Pure helpers (no I/O) so they are unit-tested (tests/cites.test.ts) and used by the content loader.
 */
const CITE = /<Cite\b[^>]*?\bn\s*=\s*(?:\{\s*(\d+)\s*\}|"(\d+)"|'(\d+)')/g;

/** Every `n` used by a <Cite> in the source, in order of appearance (duplicates kept). */
export function citeRefs(source: string): number[] {
  return [...source.matchAll(CITE)].map((m) => Number(m[1] ?? m[2] ?? m[3]));
}

/** Citation numbers that point at no source: < 1 or > number of listed sources. Sorted, unique. */
export function danglingCites(source: string, sourceCount: number): number[] {
  return [...new Set(citeRefs(source).filter((n) => n < 1 || n > sourceCount))].sort((a, b) => a - b);
}
