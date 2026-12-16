# شبیه‌ساز آمادگی (READY-SIM) — کم‌هزینه‌ترین مسیر تا دروازهٔ MVP

تولید با `python3 scripts/content-accelerate.py simulate`. مدل هزینه (نقاط تلاش، قابل ویرایش در اسکریپت): هر ادعا **3**، هر مجوز **1**، promotion **2**، پرچم انتشار **1**.

**READY فعلی: 0 از 10** · ادعاهای باز: 73 از 84 · تصاویر بدون مجوز: 109 از 109 · **هزینهٔ کل انتشار ۱۰ اثر: 358 نقطه**.

## کم‌هزینه‌ترین مسیر به MVP (≥ ۳ اثر)

3 اثر دیگر لازم است. سه اثر با کم‌ترین هزینه:

| اثر | هزینه | ادعاهای باز | تصاویر بی‌مجوز | مسدودکننده‌ها |
|---|---|---|---|---|
| hyrcanian-forests — جنگل‌های هیرکانی | **26** | 5 (5 H) | 8 | 5 claim(s) to source (5 high-priority)؛ promote fa.draft.md → fa.mdx؛ set meta status=published + verified=true (after the two above)؛ 8 approved image(s) without a verified licence |
| bisotun — بیستون | **29** | 6 (5 H) | 8 | 6 claim(s) to source (5 high-priority)؛ promote fa.draft.md → fa.mdx؛ set meta status=published + verified=true (after the two above)؛ 8 approved image(s) without a verified licence |
| takht-e-soleyman — تخت سلیمان | **29** | 6 (5 H) | 8 | 6 claim(s) to source (5 high-priority)؛ promote fa.draft.md → fa.mdx؛ set meta status=published + verified=true (after the two above)؛ 8 approved image(s) without a verified licence |

**هزینهٔ رسیدن به MVP: ≈ 84 نقطه** (به‌شرط پاک‌کردن همهٔ مسدودکننده‌های همین سه اثر).

## رتبه‌بندی همهٔ آثار (ارزان‌ترین اول)

| # | اثر | هزینه | ادعا (H) | تصاویر بی‌مجوز | fa.mdx | منتشر | READY |
|---|---|---|---|---|---|---|---|
| 1 | hyrcanian-forests | 26 | 5 (5) | 8/8 | no | no | no |
| 2 | bisotun | 29 | 6 (5) | 8/8 | no | no | no |
| 3 | takht-e-soleyman | 29 | 6 (5) | 8/8 | no | no | no |
| 4 | armenian-monastic-ensembles | 30 | 7 (6) | 6/6 | no | no | no |
| 5 | shushtar-hydraulic-system | 31 | 7 (6) | 7/7 | no | no | no |
| 6 | chogha-zanbil | 35 | 8 (6) | 8/8 | no | no | no |
| 7 | pasargadae | 37 | 7 (4) | 13/13 | no | no | no |
| 8 | naqsh-e-jahan | 42 | 8 (5) | 15/15 | no | no | no |
| 9 | persian-garden | 49 | 9 (8) | 19/19 | no | no | no |
| 10 | persepolis | 50 | 10 (2) | 17/17 | no | no | no |

## چرا این ترتیب؟

- **ادعا گران‌تر از مجوز است** (جست‌وجو + قضاوت در برابر باز کردن یک صفحه)، پس اثری با ادعای کم جلو می‌افتد.
- **promotion و پرچم انتشار فقط آخر می‌آیند**؛ بدون ادعا/مجوز بی‌معنا هستند و در هزینهٔ هر اثر لحاظ شده‌اند.
- این اعداد **شبیه‌سازی**اند، نه تأیید. هیچ‌چیز READY نمی‌شود تا مالک صفحهٔ منبع را باز کند.

مسیر اجرای جزئی به‌جزئی برای هر اثر: `docs/content-work/batch/<slug>.md` (`npm run content:accelerate -- batch`).
