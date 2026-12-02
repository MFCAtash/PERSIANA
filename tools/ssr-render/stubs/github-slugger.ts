/** Same algorithm as github-slugger (lowercase, strip punctuation, spaces → "-", duplicates get -1, -2 …). */
export default class GithubSlugger {
  private seen = new Map<string, number>();
  slug(text: string): string {
    const base = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');
    let s = base;
    const n = this.seen.get(base);
    if (n !== undefined) { s = `${base}-${n + 1}`; this.seen.set(base, n + 1); } else this.seen.set(base, 0);
    return s;
  }
  reset() { this.seen.clear(); }
}
