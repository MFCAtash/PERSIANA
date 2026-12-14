# CONTENT guide (skeleton — complete from the Atlas appendix and the Persepolis sample)

## Files per work
content/heritage/{slug}/fa.mdx (reference) · en.mdx (after Persian approval) · facts.md · media.yaml

## Frontmatter
See content-schema/frontmatter.schema.json (validated by validate-content).

## Body: 14 required sections + optional "narratives and beliefs" (always labelled)
TODO(you): paste the 14 section names exactly as in the Atlas appendix / Persepolis sample.

## Source hierarchy
1 UNESCO / ICOMOS official · 2 scholarly · 3 Encyclopaedia Iranica and similar · 4 reputable media/books · 5 general.
No invented links. Every claim → source. Legends only in the labelled section. Rewrite, never copy, UNESCO text.

## Confidence levels (facts.md table: claim | source | confidence)
confirmed · probable · disputed (+ a list of "unverified").

## Voice
One voice per work (table of 29 voices in the Atlas appendix). Pasargadae: "beginner, simple, measured".

## Quality checklist per work
[ ] intro 250–400 words   [ ] ≥5 features, ≥3 "did you know"   [ ] facts.md complete
[ ] sources open and real   [ ] ≥5 licensed images logged in media.yaml   [ ] fa approved before en
[ ] verified=true before status=published


## Pilot and pipeline (roadmap v6, ADR-0007)
Pilot manifest: `content/heritage/_pilot.yaml` (ten works, slugs, serial components, candidate UNESCO ids). Stages per work: C0 raw text (`fa.draft.md`, done) -> C1 `facts.md` skeleton (done) -> C2 match identity with the official UNESCO page -> C3 convert to the 14 sections and voice (`fa.mdx`; needs the Persepolis sample and the Atlas appendix) -> C4 verify claims, add sources, attribute disputed claims -> C5 English translation and human review. `status=published` only with `verified=true`.
Disputed or numeric claims are marked **H** in each `facts.md`. Images: put files in `content/media-inbox/` named `{slug}__{role}__{nn}.jpg` with an optional `credits.csv`, then run `python3 scripts/media-intake.py`.
Review of the received texts: `docs/phase-0/content-intake-review.md`. Generated table: `docs/phase-0/pilot-status.md`.


## Royal archive (kings and governments)
Each record lives in `content/kings/{slug}/` or `content/empires/{slug}/` with a `meta.yaml`, an optional `images/` folder and one body file per locale:

- Persian: `fa.md` — or a written `fa.mdx` / received `fa.draft.md`, which take priority (`fa.mdx` → `fa.draft.md` → `fa.md`).
- English: `en.md` — same priority (`en.mdx` → `en.draft.md` → `en.md`).

A locale with no file renders the "translation pending" note and its page stays `noindex`; it is not listed in the sitemap. YAML frontmatter at the top of a body is stripped and ignored. English pages show only the English fields from `meta.yaml` — never mix the Persian `facts` or `timeline` into them.

English workshop (`en.workshop.md`, scaffolds only — never rendered):

- Run `npm run royal:en` to generate a pre-titled English scaffold next to every Persian royal body that has no English body yet. Title/intro come from `name_en`/`summary_en` in `meta.yaml`; the 230 level-2 headings (151 distinct) come from the approved glossary in `apps/web/src/lib/royal/en-headings.ts`.
- The scaffold filename is deliberately **not** one the loader reads, so an unfinished scaffold can never become a page. Write the prose, delete each section's `TODO(en)` line, then `npm run royal:en -- --promote <slug>` promotes a fully written scaffold to `en.md` (single clean frontmatter, markers stripped) and removes the scaffold.
- `npm run royal:en -- --report` prints coverage; `-- --check` is the gate (glossary coverage, heading drift, leftover markers, scaffold next to a real body). `tests/royal-en-workshop.test.ts` fails if a Persian heading has no English entry.
- A fresh record can start from `content/_templates/en.workshop.template.md`, but generating is preferred so headings match the glossary exactly.

Imagery and covers:

- `cover:` is the record's identity image (`src`, `alt_fa`, optional `credit_fa`, `width`, `height`). It is also the face used by the archive card, the hero, the comparison view and the share card. A record with no cover shows the designed monogram tile (never a broken image).
- A government/dynasty cover may reuse a portrait already mirrored into its own `images/` folder, so a cover can be added without new imagery. Never borrow a portrait of a different person for a king — that misattributes the face.
- `gallery:` items use the same shape. Every `src` under `/royal/…` must exist in `apps/web/public`; `tests/royal-covers.test.ts` enforces this for all covers and gallery images.
