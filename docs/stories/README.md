# روایت‌ها / Stories — معماری، داده و رسانه

این سند معماری بخش «روایت‌ها» (Stories / روایت‌های مستند) را توضیح می‌دهد: مدل محتوا، نگاشت به CMS/API آینده، مسیر پردازش رسانه، ذخیره‌سازی محلی، و راهنمای ساخت/اجرا. زبان پاسخ‌های محصول دوزبانه `fa`/`en` است؛ طراحی با توکن‌های موجود `@persiana/design-tokens` و تنها CSS محلی `apps/web/src/app/stories.css` بدون CDN و بدون tracking، سازگار با `output: 'export'` است.

## نام‌گذاری و مسیرها

- بخش زیر نام «روایت‌ها» در منوی اصلی قرار دارد؛ آیتم «Video» از منو حذف شده است.
- «مجله» (Journal) نام جداگانه است و دیگر با «روایت‌ها» تداخل ندارد.
- `apps/web/src/app/[locale]/(dark)/stories/`
  - `page.tsx` → `/stories` (صفحه اصلی سینمایی، قهرمان، رده‌ها، جست‌وجو، مرتب‌سازی، فیلتر، مجموعه‌ها، طرح‌آزمایی)
  - `[slug]/page.tsx` → `/stories/[slug]` (صفحه جزئیات + پخش‌کننده سفارشی + قسمت‌های مجموعه + مرتبط + لینک آثار موجود + فهرست/اشتراک‌گذاری)
  - `series/[slug]/page.tsx` → `/stories/series/[slug]` (صفحه مستند مجموعه + قسمت‌های مرتب + پیشرفت محلی + دنبال کردن محلی)
  - `watchlist/page.tsx` → `/stories/watchlist` (فهرست تماشای محلی)
  - `history/page.tsx` → `/stories/history` (تاریخچه و ادامه تماشای محلی)
  - `showcase/page.tsx` → `/stories/showcase` (آزمایشگاه طراحی؛ انتخاب بصری چیدمان‌های قهرمان/کارت/پخش‌کننده + ماتریس ویژگی‌ها)
- `apps/web/src/app/[locale]/(dark)/video/page.tsx` → `/video` فقط یک alias/redirect قدیمی به `/stories`؛ از منو/فوتر/خانه حذف و `noindex` است.
- همه متن‌های رابط در namespace `Stories` از `apps/web/messages/fa.json` و `en.json` می‌آیند.

## مدل محتوا (Content model)

منبع داده فعلی فایل‌محور است: `apps/web/src/lib/stories/data.ts` با انواع سریالایزشونده‌ی `apps/web/src/lib/stories/types.ts`. هیچ API بیرونی، مجوز تصویر، یا اطلاعات میراث ساختگی وارد نمی‌شود؛ متن‌های روایت برای رابط به عنوان محتوای برنامه‌نویسی‌شده ثبت شده‌اند و آماده جایگزینی با CMS هستند. API میراث همچنان `0 exposed` است و چیزی منتشر/تأیید نشده نیست.

### `Story`

| فیلد | نوع | توضیح |
| --- | --- | --- |
| `id` | `string` | شناسه پایدار |
| `slug` | `string` | نامک لاتین یکتا؛ مسیر `/stories/[slug]` |
| `title` | `Bilingual` `{ fa, en }` | عنوان |
| `description` | `Bilingual` | خلاصه مستند |
| `poster` | `string` | پوستر ۱۶:۹ ساخته‌شده از فریم واقعی ویدیو (مسیر `/media/stories/posters/<slug>.jpg`) |
| `sprite` | `string` | sprite تایم‌لاین ۱۲ فریم ۱۶۰×۹۰ از فریم‌های واقعی (`/media/stories/sprites/<slug>.jpg`) |
| `src` | `string` | منبع اصلی پخش (`/media/stories/videos/<slug>.mp4`) |
| `qualities?` | `StoryQuality[]` | rendition اضافه فقط وقتی فایل واقعی وجود دارد؛ در پخش‌کننده فقط گزینه‌های موجود نمایش داده می‌شود |
| `duration` | `number` | ثانیه؛ از خود فایل اندازه‌گیری شده |
| `orientation?` | `'portrait' \| 'landscape'` | شکل ذاتی؛ همه ۱۶ فیلم عمودی `portrait` هستند و stage پخش‌کننده تطبیق می‌یابد |
| `publishedAt` | `string` ISO | تاریخ انتشار |
| `featured?` | `boolean` | عضو گزیده/قهرمان |
| `order` | `number` | ترتیب نمایش دستی |
| `seriesId?` | `string` | پیوند به `StorySeries.id` |
| `episodeNumber?` | `number` | شماره قسمت داخل مجموعه |
| `heritageSlug?` | `string` | slug اثر میراثی موجود، فقط وقتی فیلم آشکارا متعلق به آن است؛ صفحه آثار `works` |
| `tags` | `string[]` | کلیدواژه‌ها (فیلتر/جست‌وجو/مرتبط؛ بدون دسته‌بندی جدا و بدون virtual tour یا shorts) |
| `creator` | `Bilingual` | سازنده/کانال |
| `location?` | `Bilingual` | مکان |

### `StorySeries`

`id`, `slug`, `title: Bilingual`, `description: Bilingual`, `poster`, `order`, `tags`. قسمت‌ها از طریق `Story.seriesId` و `episodeNumber` به مجموعه وصل می‌شوند؛ helperها `episodesOf`, `nextInSeries`, `getSeriesWithEpisodes`, `relatedStories` در `lib/stories/data.ts` هستند.

### `StoryQuality`

`label`, `src`, `height`. کیفیت/زبان جایگزین فقط رندر می‌شود اگر واقعاً وجود داشته باشد (نه HLS جعلی، نه زیرنویس، نه زبان زیرنویس، نه transcript).

## نگاشت به CMS / API آینده

برای اتصال یک CMS یا API، `lib/stories/data.ts` را پشت همان interface جایگزین کنید:

- `STORIES` → fetch از CMS (`draft`/`published` + `verified` اضافه کنید؛ فقط `published` و `verified` در API خروجی بگیرید؛ فعلی `0 exposed`)
- `STORY_SERIES` → entity جدا «مجموعه» با `id/slug/title/description/poster/order`
- `heritageSlug` → relation به entity میراثی `works`
- `Bilingual` → `fa`/`en` یا `localized: Record<locale, ...>`
- `qualities` → renditionهای واقعی (HLS/`m3u8`, WebM...) هنگام production transcode
- `src/poster/sprite` → آدرس CDN خودی؛ سایت `no CDN` فعلی است، اما نوع `string` تغییری لازم ندارد
- `tags`/`series` → taxonomy ساده؛ دسته‌بندی‌های مستقل (تاریخی، تماتیک، معماری، میراث جهانی، فرهنگ و گردشگری...) و shorts/virtual-tour عمداً ممنوع هستند.

## ذخیره‌سازی محلی (بدون سرور)

`apps/web/src/lib/stories/store.ts` روی `localStorage` و event `persiana:story-state` یک رکورد نسخه‌دار `persiana.story.v1` نگه می‌دارد: `favorites`, `progress`, `views`, `settings`. `progress` = `{ position, duration, updatedAt, completed }`. `views` = `{ count, lastAt }` **فقط مرورگر فعلی**؛ آمار سروری جعل نمی‌شود و «محبوب» فقط از بازدیدهای ثبت‌شده محلی می‌آید و وقتی داده نیست صادقانه خالی/مخفی می‌شود. تنظیمات پخش (`autoNext`, `volume`, `muted`, `rate`) ذخیره می‌شوند. React 18+ `useSyncExternalStore` برای hydration امن است. انتخاب طرح (`hero`, `card`) در `persiana.story.variant` ذخیره می‌شود و با `useStoryVariants()` + `readVariants()` خوانده می‌شود؛ هیچ `setState` همزمان در `effect` نیست. اسکریپت کوچک `storyBoot` در `LocaleShell.tsx` قبل از hydration `data-story-hero`/`data-story-card` را روی `<html>` می‌گذارد.

## پخش‌کننده سفارشی

`apps/web/src/components/stories/VideoPlayer.tsx`: `<video>` + HTML5 API کامل، بدون کتابخانه پخش بیرونی. play/pause, seek ±10, scrub روی timeline با sprite preview واقعی + زمان, volume+mute, speed (0.5–2), quality (فقط واقعی), auto-next با countdown قابل لغو, resume از `progress` و `?t=`, up-next, وضعیت buffering/error + retry, fullscreen, cinema, PiP (اگر browser پشتیبانی کند), shortcutهای کیبورد (Space/K, ←/→, ↑/↓, M, F, C, Esc), کنترل‌های موبایل، `dir="ltr"` برای کنترل‌ها در RTL، `prefers-reduced-motion`. چند stage وجود دارد: پیش‌فرض 16:9 + پس‌زمینه ambient blur از همان پوستر برای letterbox ویدیوهای عمودی؛ در موبایل `portrait` به stage 9:16 تغییر می‌کند؛ cinema/fullscreen. هیچ زیرنویس، انتخاب زبان زیرنویس، transcript، hotspot، یا virtual tour نیست.

## رسانه (Media pipeline)

ورودی: ۱۶ فیلم `.mp4` عمودی 720×1280 (H.264/AAC نزدیک ۴.۹MB تا ۳۷MB؛ مجموع ~130MB). تمام ۱۶ فیلم کاربر به نام‌های slug نام‌گذاری شده.

- منبع committed (source): `apps/web/media/stories/videos/*.mp4`, `posters/*.jpg`, `sprites/*.jpg`, `media-manifest.json`
- خروجی استاتیک (gitignore): `apps/web/public/media/stories/...`
- `apps/web/scripts/sync-assets.mjs` ابتدا `apps/web/public/media` را تازه می‌کند و سپس `apps/web/media/stories` را به `apps/web/public/media/stories` کپی می‌کند؛ `npm run build` → `prebuild` → `sync`.
- اسکریپت بازتولید:

```bash
node scripts/build-story-media.mjs --src "C:/path/to/source/videos"
# یا پس از قرار دادن فایل‌های VID_*.mp4 در content/stories-originals/:
node scripts/build-story-media.mjs
```

اسکریپت با Playwright `chromium.launch({ channel: "chrome" })` (Chrome سیستمی، بدون download مرورگر) هر فیلم را کپی/نام‌گذاری می‌کند، `duration`, `width`, `height` می‌خواند، **پوستر واقعی** ۱۲۸۰×۷۲۰ crop مرکزی 16:9 از فریمی در ~ `posterFrac × duration` می‌سازد، و **sprite** ۱۲ فریم ۱۶۰×۹۰ از فریم‌های واقعی در موقعیت‌های ۰.5/12 تا 11.5/12 می‌سازد. `media-manifest.json` متادیتا را ذخیره می‌کند. فیلم‌ها از صفحه کاربر تأمین شده‌اند؛ مجوز/نسخه‌حقوقی هیچ‌یک تأیید نشده و API عمومی `0 exposed` است.

### transcode تولید (هنوز انجام نشده)

`ffmpeg` در این محیط نصب نیست (winget download ناموفق)؛ فعلاً تنها یک rendition تک‌کیفیت وجود دارد و `qualities` رندر نمی‌شود. برای تولید، با ffmpeg هر فیلم را به HLS/WebM renditionهای واقعی بسازید و `StoryQuality[]` و مسیرها را پر کنید؛ پیشنهاد:

```bash
# مثال؛ هنوز بخشی از repo نیست و ffmpeg اینجا نصب نیست
ffmpeg -i input.mp4 -map 0:v:0 -map 0:a:0 \
  -vf "scale=w=720:h=-2" -c:v libx264 -crf 23 -preset slow -c:a aac -b:a 128k -movflags +faststart 720p.mp4
ffmpeg -i input.mp4 -map 0:v:0 -map 0:a:0 \
  -vf "scale=w=1080:h=-2" -c:v libx264 -crf 21 -preset slow -c:a aac -b:a 160k -movflags +faststart 1080p.mp4
ffmpeg -i input.mp4 -c:v libx264 -crf 20 -movflags +faststart out.mp4
```

هرگز `quality` جعلی برچسب‌گذاری نکنید؛ فقط فایل‌های موجود `height>0`.

## اجرا و تست‌ها

```bash
npm run build -w @persiana/web     # output export + sync-assets
# سرو استاتیک؛ user verify در Chrome سیستمی:
npx serve apps/web/out -l 3000    # یا python -m http.server 3000 --directory apps/web/out
# http://localhost:3000/fa/stories/   (fa/en)

npm run typecheck -w @persiana/web
npm run lint -w @persiana/web
npm test -w @persiana/web
node scripts/smoke-routes.mjs      # routes + local references
node scripts/links-audit.mjs       # canonical/hreflang/links
node scripts/static-check.mjs      # token/CSS/route/namespace checks; stories.css included
npm run smoke                      # full smoke
npm run links:audit
npm run static:check
```

تست‌های واحد `apps/web/tests/stories.test.ts`: ۱۶ فیلم/۷ مجموعه، helperها، فرمت تاریخ/زمان فارسی/انگلیسی، local store normalization/roundtrip/views/settings/clear، انتخاب طرح. `scripts/static-check.mjs` `apps/web/src/app/stories.css` را در registry کلاس می‌گنجاند.

## Phase-5 route guards

`apps/web/src/lib/routes.json` شامل `/stories/`, `/stories/series/`, `/stories/watchlist/`, `/stories/history/`, `/stories/showcase/`, و `/video/` alias است؛ مسیر dynamic `[slug]` با `page.tsx` موجود و namespace `Stories` در `CLIENT_NAMESPACES` و هر دو فایل message. `phase5-guards.test.ts` بررسی می‌کند هر route `page.tsx` داشته باشد. پخش‌کننده `useTranslations('Stories')` استفاده می‌کند.

## محدوده (عمداً ممنوع)

virtual tourها، ویدیوی virtual-tour، short-video، دسته‌های مستقل تاریخی/تماتیک/معماری/شخصیت/رویداد/میراث جهانی/فرهنگ/گردشگری، subtitles، انتخاب زبان زیرنویس، transcript کامل، transcript search، hotspot تعاملی، و ویژگی‌های audio-story غیردرخواست. «محبوب» فقط بازدید محلی است نه analytics. مجوز محتوا/رسانه هنوز نیاز به تأیید مالک دارد؛ API `0 exposed`.
