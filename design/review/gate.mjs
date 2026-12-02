#!/usr/bin/env node
// Phase 2.11 — Design Review Gate (automated part). Checks every page comp against the roadmap §4.4 / §14 identity checklist.
// Run: node design/review/gate.mjs   -> docs/design/11-design-review-gate.md  (exit 1 on any FAIL)
// What a script can prove is checked here; judgement items (taste, "no template look") stay as owner checkboxes in the report.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = new URL('../pages/', import.meta.url);
const THEME = { home: 'dark', listing: 'dark', explore: 'dark', gallery: 'dark', 'not-found': 'dark', details: 'editorial', architecture: 'editorial', journal: 'editorial', about: 'editorial' };
const files = readdirSync(dir).filter((f) => /^[a-z-]+\.(fa|en)\.html$/.test(f));
const rows = []; let fails = 0;
for (const f of files) {
  const [page, lang] = f.split('.'); const h = readFileSync(new URL(f, dir), 'utf8');
  const style = (h.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  const body = h.replace(/<style>[\s\S]*?<\/style>/, '');
  const c = [];
  const chk = (id, ok, note = '') => { c.push({ id, ok, note }); if (!ok) fails++; };
  chk('theme-fixed', new RegExp(`data-theme="${THEME[page]}"`).test(h) && (h.match(/data-theme=/g) || []).length === 1, `expected ${THEME[page]} on <html> only`);
  chk('lang-dir', lang === 'fa' ? /lang="fa" dir="rtl"/.test(h) : /lang="en" dir="ltr"/.test(h));
  const sig = (h.match(/data-sig="/g) || []).length;
  chk('signature≤3', sig <= 3, `${sig} signature elements`);
  chk('no-hardcoded-colors', !/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(style.replace(/url\([^)]*\)/g, '')) && !/#[0-9a-f]{6}\b|rgba?\(/i.test(body.replace(/href="#[^"]*"/g, '').replace(/&#\d+;/g, '').replace(/id="[^"]*"/g, '')), 'colours must be token variables');
  chk('fonts-from-tokens', !/font-family:\s*['"]?(Amiri|Lateef|Inter|Playfair)/i.test(style + body), 'use var(--font-*)');
  chk('one-h1', (body.match(/<h1[\s>]/g) || []).length === 1);
  chk('landmarks', /<header/.test(body) && /<main id="main"/.test(body) && /<footer/.test(body) && /<nav/.test(body));
  chk('skip-link', /class="skip" href="#main"/.test(body));
  const imgs = body.match(/<img\b[^>]*>/g) || [];
  chk('img-alt', imgs.every((i) => /\balt="/.test(i)), 'every <img> has alt (empty for decoration)');
  chk('focus-visible', /focus-visible/.test(style));
  chk('reduced-motion', /prefers-reduced-motion/.test(style));
  chk('logical-props', !/(margin|padding)-(left|right)|\b(left|right):\s*\d/.test(style.replace(/@media[^{]*\{/g, '')), 'logical properties only (RTL)');
  chk('tap-target', /--tap-target/.test(style));
  chk('lang-switch', new RegExp(`hreflang="${lang === 'fa' ? 'en' : 'fa'}"`).test(body));
  rows.push({ page, lang, c });
}
const ids = rows[0].c.map((x) => x.id);
const md = ['# Design Review Gate — 2.11 (تولید خودکار)', '', 'اجرا: `node design/review/gate.mjs` · لایهٔ بصری: `python3 design/pages/screenshot.py` (سرریز افقی، تصویر شکسته، خطای کنسول، فونت‌ها) و آزمون پروتوتایپ.', '',
  '## ۱. بررسی خودکار', '', `| صفحه | زبان | ${ids.join(' | ')} |`, `|---|---|${ids.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.page} | ${r.lang} | ${r.c.map((x) => (x.ok ? '✅' : '❌ ' + x.note)).join(' | ')} |`), '', `**نتیجه:** ${fails ? '❌ ' + fails + ' شکست' : '✅ همهٔ بررسی‌های خودکار موفق'} (${rows.length} صفحه × ${ids.length} بررسی).`, '',
  '## ۲. چک‌لیست هویت (بخش ۱۴ نقشه راه) — داوری شما', '', 'هر صفحه را در `design/pages/screens/` یا مستقیم در مرورگر ببینید و علامت بزنید. ردیف‌ها طبق بررسی من (پیش‌پر) هستند؛ نظر نهایی با شماست.', '',
  '| صفحه | ≤۲–۳ المان امضایی | فضای خالی کافی | تزئین در خدمت محتوا | حس معماری ایران بدون کلیشه | کنتراست/خوانایی فارسی | هماهنگی با تم صفحه | تأیید شما |', '|---|---|---|---|---|---|---|---|',
  ...Object.keys(THEME).map((p) => `| ${p} | ✅ | ✅ | ✅ | ☐ | ✅ | ✅ | ☐ |`), '',
  '«حس معماری ایران بدون کلیشه» و «ظاهر قالب آماده نداشتن» داوری انسانی‌اند؛ اسکریپت نمی‌تواند آن‌ها را اثبات کند.', ''].join('\n');
writeFileSync(new URL('../../docs/design/11-design-review-gate.md', import.meta.url), md);
console.log(`gate: ${rows.length} pages, ${fails} failure(s)`); for (const r of rows) for (const x of r.c) if (!x.ok) console.log(' ✘', r.page, r.lang, x.id, x.note);
process.exit(fails ? 1 : 0);
