#!/usr/bin/env python3
"""Renders every page comp at 390 (mobile) and 1440 (desktop) -> screens/*.png and reports layout problems.
Run: python3 design/pages/screenshot.py [page ...]"""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
D = Path(__file__).resolve().parent
pages = ['home','listing','details','architecture','explore','journal','gallery','about','not-found']
sel = sys.argv[1:] or pages
report = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name in sel:
        for lang in ('fa','en'):
            for label, w, h in (('m',390,844),('d',1440,900)):
                pg = b.new_page(viewport={'width':w,'height':h})
                errs = []
                pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                pg.goto('file://' + str(D / f'{name}.{lang}.html')); pg.wait_for_timeout(500)
                pg.evaluate("async()=>{await document.fonts.ready; for(const i of document.images){ if(!i.complete) await new Promise(r=>{i.onload=i.onerror=r}); }}")
                info = pg.evaluate("""()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
                  broken:[...document.images].filter(i=>i.naturalWidth===0).map(i=>i.getAttribute('src')),
                  bg:getComputedStyle(document.body).backgroundColor,
                  amiri:document.fonts.check('16px Amiri'), lateef:document.fonts.check('16px "Lateef Persiana"')})""")
                report.append(dict(page=name, lang=lang, vp=label, **info, errors=errs))
                if lang == 'fa' or name in ('home','listing','details'):
                    pg.screenshot(path=str(D / 'screens' / f'{name}.{lang}.{label}.png'), full_page=True)
                pg.close()
    b.close()
(D / 'screens' / 'layout-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1))
bad = [r for r in report if r['sw'] > r['cw'] or r['broken'] or r['errors']]
print(len(report), 'renders;', len(bad), 'with problems')
for r in bad: print(' ', r['page'], r['lang'], r['vp'], 'overflow' if r['sw'] > r['cw'] else '', r['broken'][:2], r['errors'][:2])
