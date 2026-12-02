# F1 و F2 — چه چیزی لازم است و کجا بگذارید
بدون این دو فایل، تبدیل `fa.draft.md ← fa.mdx` (مرحلهٔ C3) و قفل‌شدن «۱۴ بخش» و Voice Guide ممکن نیست. نام بخش‌ها را نمی‌سازم و حدس نمی‌زنم.

| فایل | محتوا | مسیر |
|---|---|---|
| F1 | `persepolis.fa.mdx` و `facts-persepolis.md` (اثر نمونه، نسخهٔ v3) | `content/atlas-inbox/F1-…` |
| F2 | ضمیمهٔ اطلس (Addendum v2): نام دقیق ۱۴ بخش، Voice Guide، قالب MDX، قواعد منبع، چک‌لیست کیفیت | `content/atlas-inbox/F2-atlas-addendum.txt` |

پس از رسیدن: ۱) نام ۱۴ بخش در `docs/CONTENT.md` ثبت شود؛ ۲) `voice` هر اثر در frontmatter؛ ۳) هر `fa.draft.md` طبق قالب به `fa.mdx` تبدیل شود؛ ۴) `python3 scripts/phase0-check.py`.
قالب موقت (علامت‌دار، نه نهایی): `content/_templates/fa.mdx.template.md`.
