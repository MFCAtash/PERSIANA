# Round-2 moderator script

Read the bracketed lines as written; the rest is guidance for you, not to be read aloud.

## Intro (2 min)

> «ما یک وب‌سایت را می‌آزماییم، نه شما را. هیچ پاسخ درست یا غلطی وجود ندارد. می‌توانید هر لحظه متوقف شوید.
> از شما می‌خواهم بلند فکر کنید — بگویید چه می‌بینید و دنبال چه هستید. فقط یادداشت می‌نویسیم؛ بدون اجازهٔ
> کتبی صدا/تصویر ثبت نمی‌کنیم.»

Show the consent note (`consent-note.md`) and get a spoken “yes”.

## Warm-up (1 min)

> «تا حالا با سایت‌های موزه‌ای یا تاریخی کار کرده‌اید؟ آخرین باری که دنبال اطلاعات یک بنای تاریخی بودید کجا بود؟»

Use the answer to calibrate your tone, not to score anything.

## Tasks (≈ 3 min each; read the prompt, then stay silent)

1. **Persepolis and its period.** «تخت جمشید را پیدا کنید و بگویید مربوط به چه دوره‌ای است.»
2. **Gallery credit + keyboard close.** «گالری را باز کنید، تصویر سوم را ببینید، بگویید عکاس و مجوزش چیست،
   و با کیبورد ببندید.»
3. **Map, north.** «از نقشه اثری در شمال ایران پیدا کنید و صفحهٔ آن را باز کنید.»
4. **Facts and confidence.** «در صفحهٔ این اثر، یک ادعای تاریخی پیدا کنید و بگویید چقدر مطمئن است و منبعش کجاست.»
5. **Theme and language.** «زبان را عوض کنید، بعد تم را عوض کنید، و مطمئن شوید هر دو باقی می‌مانند.»
6. **Send a correction.** «جایی را پیدا کنید که بتوانید یک اصلاح برای ما بفرستید.»

After each task:

> «چقدر مطمئن بودید که کار درست را انجام دادید؟ از ۱ تا ۵.»
> «اگر بخواهید همین را برای یک دوست تعریف کنید، چه می‌گویید؟»

## Wrap-up (3 min)

> «سه کلمه که این سایت را توصیف می‌کند بگویید.»
> «اگر یک چیز را می‌توانستید عوض کنید، چه بود؟»

Write the three words and the one change into `sessions.csv` (reuse the last task row's `quote`, or add a
free row with `task=wrapup`). Compare the words against the brand axes **Monumental / Measured / Luminous**.

## After the participant leaves

- Fill missing `seconds`/`severity` while memory is fresh.
- Never “correct” a `quote` to sound better; the raw words are the evidence.
- Close with `python3 scripts/user-test-report.py --stdout` if you want an early look.
