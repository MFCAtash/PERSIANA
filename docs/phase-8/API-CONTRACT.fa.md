# قرارداد API — سخت‌سازی (صفحه‌بندی، تاکسونومی خطا، مثال‌ها)

مرجع حقیقت همان `api/openapi.yaml` است؛ این سند فقط تصمیم‌های تازه را توضیح می‌دهد تا در کد و قرارداد
هم‌زمان بمانند. تست‌ها: `apps/api/tests/test_api_hardening.py` و `scripts/check-api-contract.py`.

## ۱. صفحه‌بندی: دو نما از یک پنجره

فهرست‌های صفحه‌بندی‌شده (`/api/v1/heritage` و `/api/v1/articles`) هم `page`/`page_size` دارند و هم `cursor`.
این دو **یک پنجره** را نام می‌برند:

| فیلد | معنا |
|---|---|
| `page`, `page_size`, `total` | نمای کلاسیک صفحه |
| `total_pages` | حداقل ۱ (حتی برای فهرست خالی) |
| `has_next`, `has_prev` | آیا صفحهٔ بعد/قبل وجود دارد |
| `next_page`, `prev_page` | شمارهٔ صفحه یا `null` در انتها/ابتدا |
| `next_cursor`, `prev_cursor` | توکن مات یا `null`؛ برای درخواست پنجرهٔ بعد/قبل |

- `cursor` یک **offset** را در قالب نسخه‌دار `v1:N` (مثلاً `v1:2`) کد می‌کند، پس اگر بین دو درخواست ردیفی درج شود،
  پنجره جابه‌جا نمی‌شود. `cursor` بر `page` مقدم است. قالب در OpenAPI با
  `pattern: '^v1:(0|[1-9][0-9]{0,5}|1000000)$'` تعریف شده تا هر مقدار معتبر برای اسکیما پذیرفته شود.
- `cursor` نامعتبر (قالب نادرست، نسخهٔ ناشناخته، یا آفست خارج از بازهٔ ۰ تا ۱٬۰۰۰٬۰۰۰) →
  **۴۲۲** با `{code:"validation_error"}`؛ هرگز بی‌صدا به صفحهٔ ۱ تبدیل نمی‌شود.
- `page` بزرگ‌تر از انتها → آرایهٔ خالی، و `page` به صفحهٔ واقعیِ آخر کلمپ می‌شود (نه `prev_page: 0`).
- پیاده‌سازی واحد: `apps/api/persiana_api/pagination.py`؛ همان تابع، fixtureها را هم می‌سازد
  (`scripts/build-api-fixtures.py`) تا قرارداد و API واگرا نشوند.

مثال:

```
GET /api/v1/heritage?page_size=2
→ pagination: { page:1, page_size:2, total:10, total_pages:5, has_next:true, has_prev:false,
                next_page:2, prev_page:null, next_cursor:"v1:2", prev_cursor:null }

GET /api/v1/heritage?page_size=2&cursor=v1:2
→ pagination.page = 2
```

## ۲. تاکسونومی یکدست خطا

هر خطا دقیقاً `{ code, message }` است (`components/schemas/Error`). کلاینت باید بر `code` سوییچ کند، نه بر
`message` (که انسانی است و ممکن است تغییر کند). نگاشت مرجع در `HTTP_ERROR_CODES` در `app.py` است و در
`Error.code.enum` هم منعکس شده است:

| HTTP | `code` | کجا |
|---|---|---|
| 400 / 422 | `validation_error` | پارامتر/بدنهٔ نامعتبر، cursor بد |
| 404 | `not_found` | slug ناشناخته |
| 405 | `method_not_allowed` | متد نادرست (هدر `Allow` حفظ می‌شود) |
| 413 | `payload_too_large` | گزارش پایش > ۱۶KB |
| 415 | `unsupported_media_type` | نوع بدنهٔ نادرست |
| 429 | `rate_limited` | سقف نرخ (هدرهای `RateLimit-*`/`Retry-After`) |
| 500 | `internal_error` | خطای پیش‌بینی‌نشده — بدنه هرگز traceback ندارد؛ با `X-Request-ID` در لاگ correlate کنید |
| 503 | `not_ready` | API/دیتابیس آماده نیست |
| 401/403 | `unauthorized` / `forbidden` | رزرو برای مسیرهای آیندهٔ نوشتن |
| بقیه | `http_error` | پایی که در نقشه نیست |

- هندلر عمومی `Exception` اضافه شد: ۵۰۰ با `internal_error` و پیام ثابت، بدون نشت جزئیات.
- هندلر `StarletteHTTPException` اکنون کد را از نقشه می‌گیرد (پیش‌تر هر چیزی جز ۴۰۴ → `http_error` بود).

## ۳. مثال‌ها در قرارداد

`Error`، `Health`، `Taxon`، `SearchResult` و `Pagination` حالا `examples` دارند و برای هر endpoint
پاسخ‌های `405` (`MethodNotAllowed` با هدر `Allow`) و `500` (`ServerError`) مستند شده است.

## ۴. تست‌ها (۱۸ تازه)

`apps/api/tests/test_api_hardening.py`:

- رفت‌وبرگشت و ردِّ cursorهای نامعتبر/نسخهٔ ناشناخته؛
- برش و متای صفحه‌بندی، کلمپ صفحهٔ بیرون از انتها، فهرست خالی، مرزهای `page_size`؛
- سوییچ cursor روی همان پنجرهٔ `page`؛
- نگاشت وضعیت→کد و هم‌پوشانی `Error.code.enum` با `HTTP_ERROR_CODES`؛
- وجود فیلدهای pagination و پارامتر `Cursor` در OpenAPI و وجود `examples`؛
- ۴۰۵ مستند، cursor بد → ۴۲۲، ناوبری cursor، و ۵۰۰ بدون نشت جزئیات.