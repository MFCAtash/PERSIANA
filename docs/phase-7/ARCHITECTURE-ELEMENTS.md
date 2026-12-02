# 7.8 Architecture element descriptions

Elements: `iwan`, `dome`, `muqarnas`, `column`, `chahar-bagh` (`apps/web/src/lib/architecture.ts`). The page `/architecture/<key>/` renders a description **only** when `content/architecture/<key>/<locale>.mdx` is `published` + `verified: true` + has ≥ 1 source; otherwise it says "in preparation", states that no claim was written, and stays `noindex` (per language).

## Add a description
1. Copy `content/architecture/_template/fa.mdx` to `content/architecture/<key>/fa.mdx` (and later `en.mdx`); `key` and `locale` must match folder/file.
2. Write 1–3 short sections; every statement must be in the sources you list (tier 1–5, URL, access date).
3. Set `verified: true` and `status: published` when checked. `npm run build` validates the frontmatter (a wrong key/locale fails the build with the file name).
4. The page then shows the text, a visible **Sources** list, and becomes indexable in that language; the "mentioned in" cross-reference (derived, labelled unverified) stays below.

Nothing was written for any element in this version: no source text exists in the project, and none was invented.
