# آمادگی انتشار (تولید خودکار)

اجرا: `npm run release:readiness`  ·  نسخهٔ ماشینی: `npm run release:readiness -- --json`  ·  دروازه: `npm run release:readiness:gate` (`--gate=mvp` یا `--gate=release`)

**0 از 10 اثر READY** · claims باز: 73 از 84 (52 اولویت H) · تصاویر بدون مجوز تأییدشده: 109 از 109 · مختصات تأییدشده: خیر

## دو دروازهٔ متفاوت

| دروازه | شرط | ابزار | وضعیت |
|---|---|---|---|
| MVP (خروجی فاز ۵) | ≥ 3 اثر **منتشرشده** READY | `content:release --gate=mvp` + `content-queue --mvp` | ⛔ ناموفق |
| release (استقرار) | همهٔ 10 اثر READY + `_geo.yaml` تأییدشده | `content:release --gate=release` | ⛔ ناموفق |

دلایل دروازهٔ release:

- _geo.yaml verified is false (approximate coordinates)
- 10 of 10 works are not READY (the release gate checks every work)

> **قاعدهٔ اجراشده (۲۰۲۶-۱۲-۱۶):** `apps/web/scripts/release-check.ts` دو حالت دارد. `--gate=mvp` فقط آثار `status: published` را می‌سنجد و با ۳ اثر READY سبز می‌شود (همان معیار `content-queue --mvp`)؛ `--gate=release` (پیش‌فرض) همان دروازهٔ سخت است: همهٔ ۱۰ اثر + `_geo.yaml`. `deploy-production` هر دو گیت محتوا را اجرا می‌کند و حالت نهایی را متغیر مخزن `CONTENT_GATE` تعیین می‌کند (`release` پیش‌فرض؛ برای انتشار MVP آن را `mvp` بگذارید). مختصات تأییدشده شرط **release** است، نه MVP؛ نقشه موقعیت تقریبی را خودش تقریبی نشان می‌دهد.

## وضعیت هر اثر

| # | اثر | claims باز | تصاویر بدون مجوز | fa.mdx | en | وضعیت meta | READY |
|---|---|---|---|---|---|---|---|
| 1 | persepolis — تخت جمشید | 10/11 (2) | 17/17 | no | no | draft / ✗ | no |
| 2 | pasargadae — پاسارگاد | 7/8 (4) | 13/13 | no | no | draft / ✗ | no |
| 3 | chogha-zanbil — چغازنبیل | 8/9 (6) | 8/8 | no | no | draft / ✗ | no |
| 4 | bisotun — بیستون | 6/7 (5) | 8/8 | no | no | draft / ✗ | no |
| 5 | takht-e-soleyman — تخت سلیمان | 6/7 (5) | 8/8 | no | no | draft / ✗ | no |
| 6 | naqsh-e-jahan — میدان نقش جهان | 8/9 (5) | 15/15 | no | no | draft / ✗ | no |
| 7 | armenian-monastic-ensembles — مجموعه کلیساهای ارامنه ایران | 7/8 (6) | 6/6 | no | no | draft / ✗ | no |
| 8 | shushtar-hydraulic-system — سازه‌های آبی تاریخی شوشتر | 7/8 (6) | 7/7 | no | no | draft / ✗ | no |
| 9 | persian-garden — باغ ایرانی | 9/9 (8) | 19/19 | no | no | draft / ✗ | no |
| 10 | hyrcanian-forests — جنگل‌های هیرکانی | 5/8 (5) | 8/8 | no | no | draft / ✗ | no |

## اقدام بعدی هر اثر (مسدودکننده‌ها)

### persepolis
- 10/11 claims unresolved (2 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 17/17 approved images without a verified licence

### pasargadae
- 7/8 claims unresolved (4 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 13/13 approved images without a verified licence

### chogha-zanbil
- 8/9 claims unresolved (6 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 8/8 approved images without a verified licence

### bisotun
- 6/7 claims unresolved (5 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 8/8 approved images without a verified licence

### takht-e-soleyman
- 6/7 claims unresolved (5 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 8/8 approved images without a verified licence

### naqsh-e-jahan
- 8/9 claims unresolved (5 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 15/15 approved images without a verified licence

### armenian-monastic-ensembles
- 7/8 claims unresolved (6 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 6/6 approved images without a verified licence

### shushtar-hydraulic-system
- 7/8 claims unresolved (6 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 7/7 approved images without a verified licence

### persian-garden
- 9/9 claims unresolved (8 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 19/19 approved images without a verified licence

### hyrcanian-forests
- 5/8 claims unresolved (5 high-priority)
- no fa.mdx (promote after claims are resolved: scripts/content-promote.py)
- meta: status=draft, verified=False
- 8/8 approved images without a verified licence


## ترتیب پیشنهادی (کم‌هزینه‌ترین شروع)

۱) `npm run license:export` → پرکردن `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`
۲) `npm run content:claims` → پرکردن Source/Confidence در `facts.md` → `npm run content:promote -- <slug>`
۳) `npm run content:queue` → `npm run release:readiness` (این گزارش) → `npm run release:readiness:gate`

> این فایل هیچ‌چیز را تأیید نمی‌کند؛ فقط واقعیت فایل‌ها را گزارش می‌دهد. تأیید ادعا و مجوز فقط با بازکردن صفحهٔ منبع توسط مالک.

