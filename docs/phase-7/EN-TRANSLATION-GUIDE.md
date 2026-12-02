# 7.10 English text per work
Order (docs/CONTENT.md): Persian approved (`fa.mdx`, `verified: true`) → English `en.mdx` → human review. Until `en.mdx` exists the `/en/works/<slug>/` page shows a "pending" notice, is `noindex`, and is **not** in the sitemap (tested). `npm run content:queue` shows the `en` column per work.

## Rules
1. Translate the approved Persian text; add no fact. Same frontmatter as `fa.mdx` (copy it), `locale: en`, same sources.
2. Names: use the English name already in `meta.yaml` (`name_en`) for the work; do not invent alternative spellings.
3. Numbers and dates: copy exactly; Latin digits in English text.
4. Disputed claims keep their attribution ("according to …").
5. Section headings in the same order/count as the Persian (section numbers are generated).
6. Human review before `verified: true` on the English file.

## Glossary already used by the site (UI, not claims)
| fa | en |
|---|---|
| ایوان | Iwan |
| گنبد | Dome |
| مقرنس | Muqarnas |
| ستون | Column |
| چهارباغ | Chahar Bagh |
| میراث جهانی | World Heritage |
| راستی‌آزمایی‌نشده | Unverified |
| منابع | Sources |
Add new rows here before using a term in more than one text.
