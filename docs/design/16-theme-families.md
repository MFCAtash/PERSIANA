# ۱۶ — Theme Families (خانواده‌های تم) — ADR-0019

۱۲ خانوادهٔ تم هنر و معماری ایران، هر یک با دو حالت: **سینمایی (تاریک)** و **تحریریه (روشن)**. خانواده‌ها از طریق `data-maqam` اعمال میشوند؛ `data-theme` همان `dark`/`editorial` باقی میماند (ADR-0003).

## فهرست

| id |fa| اثر | حالت پیشفرض |
| --- | --- | --- | --- |
| `persepolis-stone` | سنگ و زر | تخت جمشید | cinematic |
| `naqsh-tile` | فیروزه و کاشی | نقش جهان | cinematic |
| `chogha-adobe` | گل و آفتاب | چغازنبیل | editorial |
| `pasargadae-green` | آرامش سبز و سنگ | پاسارگاد | editorial |
| `bisotun-stone` | سنگنگاره و ابر | بیستون | cinematic |
| `takht-fire` | آتش و آیینه | تخت سلیمان | cinematic |
| `armenian-basalt` | سنگ سیاه و سرخ آجری | مجموعه ارمنی | cinematic |
| `shushtar-water` | آب و آسیاب | شوشتر | cinematic |
| `persian-garden` | چهارباغ | باغ ایرانی | cinematic |
| `hyrcanian-mist` | مه و سبز | هیرکانی | editorial |
| `safavid-isfahani` | اصفهانی | صفوی/ویژه | editorial |
| `sasanian-silver` | نقره و مروارید | ساسانی/ویژه | editorial |

## منبع و ساخت

```
packages/design-tokens/src/theme-families.source.json   منبع ۶ ماده × ۲ حالت
packages/design-tokens/scripts/build-theme-families.mjs  مولد بدون وابستگی
packages/design-tokens/src/theme-families.css            خروجی generated
design/review/theme-family-contrast.mjs                  ۲۸۸ چک WCAG
```

```bash
npm run families:build
npm run design:families:contrast   # PASS: 288 checks
```

## استفاده

```tsx
// سرور، بدون flash؛ خانوادهٔ پیشفرض هر گروه مسیر
<html data-theme="editorial" data-maqam="shushtar-water" data-mode="editorial" />
```

### انتخابگر جهانی تم (اصلاحیهٔ ADR-0019)

یک انتخابگر واحد در هدر (`ThemeSwitcher`) روی `<html>` مینویسد:

```tsx
el.setAttribute('data-maqam', family);
el.setAttribute('data-mode', mode);
localStorage.setItem('persiana-theme', JSON.stringify({ maqam: family, mode }));
```

- انتخاب کاربر **در همهٔ صفحهها** اعمال میشود؛ هیچ صفحهای خانوادهٔ خودش را از اسلاگ مشتق نمیکند و `<Maqam>` صفحهای حذف شده است.
- هر خانواده یک **نام کوتاه** در کشویی دارد (مثلاً «سنگ و زر»، «فیروزه و کاشی»، «آب و آسیاب»، «چهارباغ»، «نقره») و نام کامل در `MAQAM_META` میماند.
- کشویی شامل کلید دوحالتی «سینمایی / تحریریه» و «پیشفرض» (بازگشت به تم همان گروه مسیر) است.
- `localStorage` فقط با اقدام صریح کاربر نوشته میشود (هرگز در `useEffect`)؛ اسکریپت درونخطی `themeBoot` در `LocaleShell` مقدار ذخیرهشده را پیش از اولین رنگآمیزی اعمال میکند و `suppressHydrationWarning` روی `<html>` است.
- کلید `Esc` و کلیک بیرون، کشویی را میبندد؛ `aria-expanded`/`aria-pressed` و برچسب کامل برای صفحهخوانها حاضر است.

### پایداری در حین توسعه

سرویس ورکر فقط در بیلد production ثبت میشود؛ در `next dev` هر ورکر و کش قدیمی پاک میشود تا HTML و CSS کهنه دوباره نمایش داده نشود. در production استراتژی Network-first است، بنابراین پس از rebuild هیچ چک قدیمی سرو نمیشود. اسکریپت `themeBoot` به صورت inline در `<head>` اجرا میشود تا پیش از اولین رنگآمیزی اعمال شود.

### زبان

`LanguageSwitcher` در کنار انتخابگر تم قرار دارد و با `next-intl` فقط بخش زبان مسیر را عوض میکند (`/fa/…` ⇄ `/en/…`) تا کاربر روی همان صفحه بماند. تم انتخابشده مستقل از زبان در `localStorage` میماند و پس از تعویض زبان هم اعمال میشود. نام کامل زبان روی صفحههای عریض و کد `FA`/`EN` روی صفحههای باریک نمایش داده میشود.

ترتیب بارگذاری CSS:

```
tokens.css → ui.css → components.css → maqams.css → theme-families.css → haft-eghlim.css
```

## قواعد

- تنها ۶ ماده در منبع تعریف میشود؛ بقیهٔ توکنها توسط `color-mix()` مشتق میشوند.
- `--tf-*` به `--color-*` نگاشت میشود؛ هیچ کامپوننتی مستقیم از `--tf-*` استفاده نمیکند.
- سقف ۳ عنصر امضایی و حداقل ۴٫۵:۱ متن / ۳:1 UI حفظ میشود.
- چاپ همان پالت را تکرنگ میکند؛ `print stylesheet` موجود کافی است.

## تأیید

`npm run design:gate:v2` ← ۴۵/۴۵ PASS (شامل چکهای F1–F7).
