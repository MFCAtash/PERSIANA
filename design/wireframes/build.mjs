// Phase 2.7 — mobile-first wireframes for all nine pages (grayscale, token neutrals, RTL).
// Run: node design/wireframes/build.mjs  -> design/wireframes/wireframes.html
import { writeFileSync } from 'node:fs';
// block types: hdr, hero, text, h, img, cards:n, filters, search, list:n, map, form, facts, toc, tl:n, masonry, foot, div, cta, lb, big404
// [type, label(fa), height(px, mobile)], desktop arrangement uses same blocks in `cols` groups.
const P = [
 { k: 'home', fa: 'خانه', theme: 'Dark Luxury', goal: 'جذب و هدایت به کاوش آثار', sig: 'قاب ایوان Hero · جداکنندهٔ گل‌ده‌پر · فریز پلکانی (فوتر)',
   m: [['hdr','هدر + منو'],['hero','Hero: عنوان، توضیح، ۲ CTA',200],['img','تصویر Hero در قاب ایوان',260],['div','جداکننده'],['h','آثار منتخب'],['cards:3','کارت اثر ×۳'],['h','نقشه: دعوت به کاوش'],['map','پیش‌نمایش نقشه'],['h','معماری: ۳ عنصر'],['cards:3','کارت عنصر'],['foot','فوتر']],
   d: [['hdr'],['cols2','متن Hero | تصویر ایوان'],['div'],['cards:3'],['cols2','متن نقشه | پیش‌نمایش'],['cards:3'],['foot']] ,
   notes: ['ترتیب مطالعه: عنوان ← CTA اصلی ← آثار ← نقشه','فقط یک CTA اصلی (طلایی) در Hero','Hero: پوستر ثابت؛ ویدیوی بی‌صدا فقط دسکتاپ و بدون Reduced Motion/Save-Data'] },
 { k: 'listing', fa: 'فهرست آثار', theme: 'Dark Luxury', goal: 'یافتن اثر با جست‌وجو و فیلتر', sig: 'جداکنندهٔ پلکانی',
   m: [['hdr','هدر'],['h','عنوان + توضیح'],['div'],['search','جست‌وجو'],['filters','چیپ‌های فیلتر (اسکرول افقی)'],['cap','تعداد نتایج'],['cards:4','کارت‌ها (یک ستون)'],['foot','فوتر']],
   d: [['hdr'],['h'],['div'],['cols2','جست‌وجو | فیلترها'],['cards:3'],['cards:3'],['foot']],
   notes: ['فیلترها در URL (قابل اشتراک)','حالت خالی: «اثری یافت نشد» + پاک‌کردن فیلتر','نتیجه‌ها با aria-live اعلام شوند'] },
 { k: 'details', fa: 'جزئیات اثر', theme: 'Editorial', goal: 'خواندن عمیق با منبع و اطمینان', sig: 'جداکنندهٔ گل‌ده‌پر',
   m: [['hdr','هدر'],['crumb','مسیر'],['img','تصویر شاخص + عنوان',220],['facts','اطلاعات کلیدی (جمع‌شونده)'],['text','بخش‌ها (۱۴ بخش پس از F2)',260],['img','تصویر + کردیت',160],['text','پول‌کوت',80],['list:3','منابع + سطح اطمینان'],['cards:3','آثار مرتبط'],['foot','فوتر']],
   d: [['hdr'],['crumb'],['img','تصویر شاخص'],['cols3','فهرست مطالب چسبان | متن مقاله | اطلاعات کلیدی'],['cards:3'],['foot']],
   notes: ['عرض متن ≤ ۶۵ نویسه / --container-prose','هر ادعا: نشان اطمینان؛ محل‌بحث با نسبت‌دهی','موبایل: فهرست مطالب = منوی کشویی بالای متن'] },
 { k: 'architecture', fa: 'معماری', theme: 'Editorial', goal: 'شناخت دوره‌ها و عناصر', sig: 'جداکنندهٔ پلکانی',
   m: [['hdr'],['h','عنوان'],['div'],['tl:4','خط زمان دوره‌ها (عمودی)'],['cards:3','عناصر معماری'],['foot']],
   d: [['hdr'],['h'],['div'],['tl:4','خط زمان افقی'],['cards:3'],['cards:3'],['foot']],
   notes: ['هر عنصر ← آثار مرتبط','دوره‌ها با فیلتر در فهرست آثار پیوند دارند'] },
 { k: 'explore', fa: 'کاوش ایران', theme: 'Dark Luxury', goal: 'کاوش مکانی آثار', sig: 'مرز نقشه (SVG)',
   m: [['hdr'],['h','عنوان'],['filters','فیلتر دوره'],['map','نقشهٔ SVG + پین‌ها',280],['facts','کارت اثر انتخاب‌شده (Bottom sheet)'],['list:5','فهرست آثار'],['foot']],
   d: [['hdr'],['h'],['filters'],['cols2','نقشه | کارت انتخاب + فهرست'],['foot']],
   notes: ['پین = دکمه با نام قابل‌خواندن و فوکوس','نقشه بدون سرویس بیرونی؛ نسخهٔ فهرستی هم‌ارز برای صفحه‌خوان'] },
 { k: 'journal', fa: 'ژورنال', theme: 'Editorial', goal: 'مطالعهٔ یادداشت‌ها', sig: 'جداکنندهٔ گل‌ده‌پر',
   m: [['hdr'],['h'],['img','نوشتهٔ ویژه',180],['text','چکیده'],['div'],['cards:4','فهرست نوشته‌ها'],['foot']],
   d: [['hdr'],['h'],['cols2','تصویر ویژه | چکیده'],['div'],['cards:3'],['foot']],
   notes: ['زمان مطالعه و دسته روی هر کارت'] },
 { k: 'gallery', fa: 'گالری', theme: 'Dark Luxury', goal: 'دیدن تصاویر با کردیت', sig: '—',
   m: [['hdr'],['h'],['filters'],['masonry','شبکهٔ ۲ ستونه'],['lb','Lightbox (تمام‌صفحه)'],['foot']],
   d: [['hdr'],['h'],['filters'],['masonry','شبکهٔ ۴ ستونه'],['foot']],
   notes: ['Lightbox: Esc، فلش‌ها، تله فوکوس، کردیت زیر تصویر'] },
 { k: 'about', fa: 'درباره / تماس', theme: 'Editorial', goal: 'اعتماد و ارتباط', sig: 'جداکنندهٔ گل‌ده‌پر',
   m: [['hdr'],['h','درباره'],['div'],['cards:3','اصول'],['h','تماس'],['form','فرم: نام، ایمیل، پیام'],['foot']],
   d: [['hdr'],['h'],['div'],['cards:3'],['cols2','متن تماس | فرم'],['foot']],
   notes: ['خطای فرم: متن + aria-invalid، نه فقط رنگ'] },
 { k: '404', fa: '۴۰۴', theme: 'Dark Luxury', goal: 'بازیابی مسیر', sig: 'جداکنندهٔ گل‌ده‌پر',
   m: [['hdr'],['big404','۴۰۴ + پیام'],['div'],['cta','۲ دکمه'],['search','جست‌وجو'],['foot']],
   d: [['hdr'],['big404'],['div'],['cta'],['foot']],
   notes: ['لحن ملایم؛ بدون تقصیر‌دادن کاربر'] },
];
const H = { hdr: 48, hero: 120, text: 110, h: 54, img: 150, cards: 90, filters: 36, search: 44, list: 40, map: 180, form: 200, facts: 90, toc: 60, tl: 80, masonry: 220, foot: 80, div: 20, cta: 44, lb: 200, big404: 140, crumb: 24, cap: 20, cols2: 150, cols3: 170 };
function block(b, mobile) {
  const [t, label, h] = b; const [kind, n] = t.split(':'); const lab = label ? `<i>${label}</i>` : `<i>${kind}</i>`;
  const hh = h || H[kind] || 60;
  if (kind === 'cards') { const c = Number(n) || 3; return `<div class="grp">${Array.from({ length: mobile ? Math.min(c, 2) : c }, () => `<div class="bx" style="height:${hh}px"></div>`).join('')}${lab}</div>`; }
  if (kind === 'list') return `<div class="grp col">${Array.from({ length: Number(n) || 3 }, () => '<div class="ln"></div>').join('')}${lab}</div>`;
  if (kind === 'tl') return `<div class="grp ${mobile ? 'col' : ''}">${Array.from({ length: Number(n) || 4 }, () => `<div class="bx s"></div>`).join('')}${lab}</div>`;
  if (kind === 'cols2') return `<div class="grp">${[1, 1].map(() => `<div class="bx" style="height:${hh}px"></div>`).join('')}${lab}</div>`;
  if (kind === 'cols3') return `<div class="grp g3"><div class="bx" style="height:${hh}px"></div><div class="bx x" style="height:${hh}px"></div><div class="bx" style="height:${hh}px"></div>${lab}</div>`;
  if (kind === 'div') return `<div class="dv"></div>`;
  if (kind === 'filters') return `<div class="grp">${Array.from({ length: 5 }, () => '<div class="chp"></div>').join('')}${lab}</div>`;
  if (kind === 'img' || kind === 'map' || kind === 'masonry' || kind === 'lb') return `<div class="bx ph" style="height:${hh}px">${lab}</div>`;
  if (kind === 'hdr') return `<div class="bx hd" style="height:${hh}px">${lab}</div>`;
  if (kind === 'foot') return `<div class="bx ft" style="height:${hh}px">${lab}</div>`;
  return `<div class="bx" style="height:${hh}px">${lab}</div>`;
}
const frame = (p, mobile) => `<div class="frame ${mobile ? 'm' : 'd'}"><div class="fl">${mobile ? '۳۷۵ موبایل' : '۱۲۸۰ دسکتاپ'}</div>${(mobile ? p.m : p.d).map((b, i) => `<div class="blk"><b>${i + 1}</b>${block(b, mobile)}</div>`).join('')}</div>`;
const html = `<!doctype html><html lang="fa" dir="rtl" data-theme="editorial"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PERSIANA — وایرفریم‌ها (فاز ۲.۷)</title>
<link rel="stylesheet" href="../../packages/fonts/fonts.css"><link rel="stylesheet" href="../../packages/design-tokens/dist/tokens.css">
<style>*{box-sizing:border-box}body{margin:0;background:var(--color-bg-surface2);color:var(--color-text-primary);font:16px/1.7 var(--font-ui);padding:var(--space-8) var(--space-4)}
h1,h2{font-family:var(--font-display);margin:0}.pg{max-width:1500px;margin:0 auto var(--space-16)}.pg>header{margin-block-end:var(--space-6);border-block-end:1px solid var(--color-border-strong);padding-block-end:var(--space-4)}
.meta{display:flex;gap:var(--space-6);flex-wrap:wrap;color:var(--color-text-secondary)}.row{display:flex;gap:var(--space-8);align-items:flex-start;flex-wrap:wrap}
.frame{background:var(--color-bg-surface1);border:1px solid var(--color-border-strong);padding:10px;position:relative}.frame.m{width:375px}.frame.d{width:900px;max-width:100%}.fl{font:12px var(--font-en-body);color:var(--color-text-secondary);margin-block-end:6px;direction:ltr}
.blk{position:relative;margin-block-end:8px}.blk>b{position:absolute;inset-inline-start:-4px;inset-block-start:-4px;z-index:1;background:var(--color-accent-primary);color:var(--color-text-on-accent);width:18px;height:18px;border-radius:50%;font:11px/18px var(--font-ui);text-align:center}
.bx{background:var(--color-bg-surface3);border:1px dashed var(--color-border-strong);display:flex;align-items:center;justify-content:center;flex:1;min-width:0}.bx.s{height:46px}.bx.x{flex:2}.bx.ph{background:repeating-linear-gradient(45deg,var(--color-bg-surface3) 0 8px,var(--color-bg-surface2) 8px 16px);width:100%}.bx.hd,.bx.ft{background:var(--color-bg-surface2)}
.bx i,.grp i{font-style:normal;font-size:13px;color:var(--color-text-primary);background:var(--color-bg-surface1);padding:0 6px;border-radius:3px}.grp{display:flex;gap:8px;position:relative;align-items:stretch;flex-wrap:wrap}.grp.col{flex-direction:column}.grp i{position:absolute;inset-inline-start:6px;inset-block-end:4px}
.ln{height:28px;background:var(--color-bg-surface3);border:1px dashed var(--color-border-strong)}.chp{height:28px;width:60px;border-radius:99px;background:var(--color-bg-surface3);border:1px dashed var(--color-border-strong)}.dv{height:10px;border-block:1px solid var(--color-border-accent);margin-block:6px;opacity:.7}.g3{flex-wrap:nowrap}
aside{max-width:340px;font-size:14px}aside h3{font-family:var(--font-ui);margin:0 0 var(--space-2);color:var(--color-text-accent)}aside li{margin-block-end:6px}.tag{display:inline-block;padding:0 10px;border-radius:99px;border:1px solid var(--color-border-accent);color:var(--color-text-accent)}
</style><body><h1>وایرفریم‌ها — فاز ۲.۷ (موبایل اول)</h1><p>چیدمان و سلسله‌مراتب بدون رنگ/تزئین. شماره‌ها در هر فریم با یادداشت‌ها و طراحی نهایی (۲.۸) یکی است. تم هر صفحه طبق جدول ۴.۴.</p>
${P.map((p) => `<section class="pg" id="${p.k}"><header><h2>${p.fa}</h2><div class="meta"><span class="tag">${p.theme}</span><span>هدف: ${p.goal}</span><span>عناصر امضایی: ${p.sig}</span></div></header><div class="row">${frame(p, true)}${frame(p, false)}<aside><h3>یادداشت‌ها</h3><ul>${p.notes.map((n) => `<li>${n}</li>`).join('')}</ul><h3>حالت‌ها</h3><ul><li>بارگذاری: Skeleton</li><li>خالی / خطا: پیام + اقدام بعدی</li><li>RTL و LTR: ساختار آینه‌ای</li></ul></aside></div></section>`).join('')}</body></html>`;
writeFileSync(new URL('./wireframes.html', import.meta.url), html);
console.log('wireframes built:', P.length, 'pages');
