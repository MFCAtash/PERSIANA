#!/usr/bin/env python3
"""Content accelerator — turn the 109-images / 84-claims backlog into a cheapest-first work plan.

    python3 scripts/content-accelerate.py simulate    # docs/phase-5/READY-SIM.md
    python3 scripts/content-accelerate.py batch       # docs/content-work/batch/* + docs/phase-0/licence-todo.csv
    python3 scripts/content-accelerate.py review      # docs/phase-5/REVIEW-FLAGS.md (consistency self-check)
    python3 scripts/content-accelerate.py all
    python3 scripts/content-accelerate.py --root=/tmp/x simulate --stdout   # inspect another tree (tests)

It never edits facts.md / media.yaml / the licence register and never marks anything verified. It reuses the
SAME READY rule as scripts/content-queue.py and the SAME licence vocabulary as scripts/license-register.py
(ALLOWED), so it cannot become a second opinion. `simulate` adds the one thing the other tools do not: an
explicit **cost model** (below) that answers "which three works get us to the MVP gate cheapest?" and "what
would it cost to publish all ten?". Edit the COST constants to argue with the estimate.
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
HERE = Path(__file__).resolve().parent

# ---- the cost model (explicit judgement; edit to argue with it) -----------------
# "effort points", not minutes. A claim needs real research; a licence needs one page opened; promotion and
# the publish flag are cheap but always last. Change these and the ranking changes — that is the point.
CLAIM_COST = 3
LICENCE_COST = 1
FA_COST = 2
PUBLISH_COST = 1
MVP_REQUIRED = 3


def _load_module(name: str):
    import importlib.util

    spec = importlib.util.spec_from_file_location(name, HERE / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


register = _load_module('license-register')
ALLOWED = list(register.ALLOWED)
YES = {'yes', 'y', 'true', '1', 'بله', 'x'}


def load_yaml(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return yaml.safe_load(path.read_text(encoding='utf8')) or {}
    except yaml.YAMLError:
        return {}


def claims(work_dir: Path) -> list[dict]:
    path = work_dir / 'facts.md'
    rows: list[dict] = []
    if not path.exists():
        return rows
    for line in path.read_text(encoding='utf8').splitlines():
        match = re.match(r'^\|\s*(\d+)\s*\|(.+)\|\s*$', line)
        if not match:
            continue
        cells = [c.strip() for c in match.group(2).split('|')]
        if len(cells) >= 4:
            rows.append(
                {
                    'n': int(match.group(1)),
                    'claim': cells[0],
                    'section': cells[1],
                    'source': cells[2],
                    'conf': cells[3].lower(),
                    'high': cells[4].startswith('H') if len(cells) > 4 else False,
                }
            )
    return rows


def open_claims(rows: list[dict]) -> list[dict]:
    return [c for c in rows if c['source'].upper() in ('TODO', '') or c['conf'] == 'unverified']


def is_verified(value: str) -> bool:
    return str(value or '').strip().lower() in YES


def register_rows(root: Path, slug: str | None = None) -> list[dict]:
    path = root / 'docs' / 'phase-0' / 'image-license-register.csv'
    if not path.exists():
        return []
    with path.open(encoding='utf-8-sig', newline='') as fh:
        rows = list(csv.DictReader(fh))
    return [r for r in rows if slug is None or r.get('work_slug') == slug]


def work_plan(root: Path, slug: str, meta_extra: dict) -> dict:
    heritage = root / 'content' / 'heritage'
    work_dir = heritage / slug
    meta = load_yaml(work_dir / 'meta.yaml')
    media = load_yaml(work_dir / 'media.yaml')
    rows = claims(work_dir)
    unresolved = open_claims(rows)
    images = [i for i in (media.get('images') or []) if i.get('status') == 'approved']
    unlicensed = [i for i in images if not i.get('license_verified')]
    fa_mdx = (work_dir / 'fa.mdx').exists()
    published = meta.get('status') == 'published'
    verified = meta.get('verified') is True

    blockers: list[str] = []
    if unresolved:
        blockers.append(f'{len(unresolved)} claim(s) to source ({sum(1 for c in unresolved if c["high"])} high-priority)')
    if not fa_mdx:
        blockers.append('promote fa.draft.md → fa.mdx')
    if not published or not verified:
        blockers.append('set meta status=published + verified=true (after the two above)')
    if unlicensed:
        blockers.append(f'{len(unlicensed)} approved image(s) without a verified licence')

    cost = len(unresolved) * CLAIM_COST + len(unlicensed) * LICENCE_COST + (0 if fa_mdx else FA_COST) + (0 if (published and verified) else PUBLISH_COST)

    return {
        'slug': slug,
        'name': meta.get('name_fa') or meta_extra.get('name_fa') or slug,
        'order': meta_extra.get('order', meta.get('intake_order', 99)),
        'claims': len(rows),
        'openClaims': len(unresolved),
        'highOpen': sum(1 for c in unresolved if c['high']),
        'images': len(images),
        'unlicensed': len(unlicensed),
        'faMdx': fa_mdx,
        'published': published and verified,
        'cost': cost,
        'ready': not blockers,
        'blockers': blockers,
        'claimRows': rows,
        'regRows': register_rows(root, slug),
    }


def collect(root: Path) -> dict:
    heritage = root / 'content' / 'heritage'
    pilot = load_yaml(heritage / '_pilot.yaml')
    worked = pilot.get('works') or []
    entries = [w for w in worked if isinstance(w, dict) and w.get('slug')]
    if not entries:
        entries = [{'slug': p.name, 'order': 99} for p in sorted(heritage.iterdir()) if p.is_dir() and (p / 'meta.yaml').exists()] if heritage.exists() else []
    works = [work_plan(root, w['slug'], {'order': w.get('order', w.get('intake_order', 99)), 'name_fa': w.get('name_fa')}) for w in entries]
    works.sort(key=lambda w: (w['cost'], w['order'], w['slug']))

    ready = [w for w in works if w['ready']]
    need = max(0, MVP_REQUIRED - len(ready))
    candidates = [w for w in works if not w['ready']]
    cheapest = candidates[:need] if need else []
    totals = {
        'works': len(works),
        'ready': len(ready),
        'openClaims': sum(w['openClaims'] for w in works),
        'claims': sum(w['claims'] for w in works),
        'unlicensed': sum(w['unlicensed'] for w in works),
        'images': sum(w['images'] for w in works),
        'backlogCost': sum(w['cost'] for w in works),
        'mvpCost': sum(w['cost'] for w in cheapest),
    }
    return {
        'root': str(root),
        'works': works,
        'totals': totals,
        'mvp': {
            'required': MVP_REQUIRED,
            'readyNow': len(ready),
            'missing': need,
            'passes': len(ready) >= MVP_REQUIRED,
            'cheapest': [w['slug'] for w in cheapest],
        },
    }


# ---- simulate ---------------------------------------------------------------------

def simulate_markdown(report: dict) -> str:
    t = report['totals']
    mvp = report['mvp']
    lines = [
        '# شبیه‌ساز آمادگی (READY-SIM) — کم‌هزینه‌ترین مسیر تا دروازهٔ MVP',
        '',
        f"تولید با `python3 scripts/content-accelerate.py simulate`. مدل هزینه (نقاط تلاش، قابل ویرایش در اسکریپت): "
        f"هر ادعا **{CLAIM_COST}**، هر مجوز **{LICENCE_COST}**، promotion **{FA_COST}**، پرچم انتشار **{PUBLISH_COST}**.",
        '',
        f"**READY فعلی: {t['ready']} از {t['works']}** · ادعاهای باز: {t['openClaims']} از {t['claims']} · "
        f"تصاویر بدون مجوز: {t['unlicensed']} از {t['images']} · **هزینهٔ کل انتشار ۱۰ اثر: {t['backlogCost']} نقطه**.",
        '',
        '## کم‌هزینه‌ترین مسیر به MVP (≥ ۳ اثر)',
        '',
    ]
    if mvp['passes']:
        lines.append('در حال حاضر ≥ ۳ اثر READY داریم؛ دروازهٔ MVP باز است.')
    else:
        lines.append(f"{mvp['missing']} اثر دیگر لازم است. سه اثر با کم‌ترین هزینه:")
        lines.append('')
        lines.append('| اثر | هزینه | ادعاهای باز | تصاویر بی‌مجوز | مسدودکننده‌ها |')
        lines.append('|---|---|---|---|---|')
        cheapest = {w['slug']: w for w in report['works']}
        for slug in mvp['cheapest']:
            w = cheapest[slug]
            lines.append(f"| {slug} — {w['name']} | **{w['cost']}** | {w['openClaims']} ({w['highOpen']} H) | {w['unlicensed']} | {'؛ '.join(w['blockers'])} |")
        lines.append('')
        lines.append(f"**هزینهٔ رسیدن به MVP: ≈ {t['mvpCost']} نقطه** (به‌شرط پاک‌کردن همهٔ مسدودکننده‌های همین سه اثر).")
    lines += [
        '',
        '## رتبه‌بندی همهٔ آثار (ارزان‌ترین اول)',
        '',
        '| # | اثر | هزینه | ادعا (H) | تصاویر بی‌مجوز | fa.mdx | منتشر | READY |',
        '|---|---|---|---|---|---|---|---|',
    ]
    for i, w in enumerate(report['works'], 1):
        lines.append(
            f"| {i} | {w['slug']} | {w['cost']} | {w['openClaims']} ({w['highOpen']}) | {w['unlicensed']}/{w['images']} | "
            f"{'yes' if w['faMdx'] else 'no'} | {'yes' if w['published'] else 'no'} | {'YES' if w['ready'] else 'no'} |"
        )
    lines += [
        '',
        '## چرا این ترتیب؟',
        '',
        '- **ادعا گران‌تر از مجوز است** (جست‌وجو + قضاوت در برابر باز کردن یک صفحه)، پس اثری با ادعای کم جلو می‌افتد.',
        '- **promotion و پرچم انتشار فقط آخر می‌آیند**؛ بدون ادعا/مجوز بی‌معنا هستند و در هزینهٔ هر اثر لحاظ شده‌اند.',
        '- این اعداد **شبیه‌سازی**اند، نه تأیید. هیچ‌چیز READY نمی‌شود تا مالک صفحهٔ منبع را باز کند.',
        '',
        'مسیر اجرای جزئی به‌جزئی برای هر اثر: `docs/content-work/batch/<slug>.md` (`npm run content:accelerate -- batch`).',
        '',
    ]
    return '\n'.join(lines)


# ---- batch briefs -------------------------------------------------------------------

def batch_work_markdown(work: dict) -> str:
    lines = [
        f"# بستهٔ کاری: {work['name']}  (`{work['slug']}`)",
        '',
        f"هزینهٔ تخمینی: **{work['cost']} نقطه** · ادعاهای باز: {work['openClaims']} · تصاویر بی‌مجوز: {work['unlicensed']}",
        '',
        'این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.',
        '',
        '## ۱. مجوز تصاویر',
        '',
    ]
    todo = [r for r in work['regRows'] if not is_verified(r.get('license_verified'))]
    if not todo:
        lines.append('- هیچ تصویر بدون مجوز تأییدشده‌ای نیست.')
    else:
        lines += ['| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |', '|---|---|---|---|---|---|---|---|']
        for r in todo:
            lines.append(
                f"| {r.get('file_name')} | {r.get('role')} | {r.get('width')}×{r.get('height')} | {r.get('auto_issues') or '—'} | "
                f"{r.get('source_url') or ''} | {r.get('author') or ''} | {r.get('license') or ''} | {r.get('license_verified') or ''} |"
            )
        lines += ['', f"مجوزهای مجاز: {', '.join(ALLOWED)}. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`."]
    lines += ['', '## ۲. ادعاها', '']
    unresolved = open_claims(work['claimRows'])
    if not unresolved:
        lines.append('- هیچ ادعای بازی نیست.')
    else:
        lines += ['| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |', '|---|---|---|---|---|']
        for c in unresolved:
            lines.append(f"| {c['n']} | {c['claim']} | {c['section']} | | |")
        lines += ['', 'درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.']
    lines += [
        '',
        '## ۳. انتشار',
        '',
        '1. با تمام‌شدن ادعاها: `npm run content:promote -- ' + work['slug'] + '` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).',
        '2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.',
        '3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).',
        '',
    ]
    return '\n'.join(lines)


def batch_index_markdown(report: dict) -> str:
    t = report['totals']
    cheapest = set(report['mvp']['cheapest'])
    lines = [
        '# بستهٔ کاری محتوا — فهرست',
        '',
        f"تولید با `npm run content:accelerate -- batch`. READY: {t['ready']}/{t['works']} · هزینهٔ کل: {t['backlogCost']} نقطه.",
        '',
        '| اولویت | اثر | هزینه | ادعا (H) | تصاویر بی‌مجوز | بسته |',
        '|---|---|---|---|---|---|',
    ]
    for i, w in enumerate(report['works'], 1):
        star = ' ⭐' if w['slug'] in cheapest else ''
        lines.append(f"| {i}{star} | {w['slug']} | {w['cost']} | {w['openClaims']} ({w['highOpen']}) | {w['unlicensed']}/{w['images']} | [باز کن]({w['slug']}.md) |")
    lines += ['', '⭐ = از سه اثر کم‌هزینه‌ترین برای رسیدن به دروازهٔ MVP.', '', 'مرجع کلی: `docs/content-work/README.fa.md` · `docs/phase-5/READY-SIM.md`.', '']
    return '\n'.join(lines)


def write_batch(root: Path, report: dict) -> list[str]:
    out_dir = root / 'docs' / 'content-work' / 'batch'
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for w in report['works']:
        path = out_dir / f"{w['slug']}.md"
        path.write_text(batch_work_markdown(w), encoding='utf8')
        written.append(str(path))
    index = out_dir / 'INDEX.md'
    index.write_text(batch_index_markdown(report), encoding='utf8')
    written.append(str(index))

    # one merged "to do" CSV for all images without a verified licence, cheapest work first
    csv_path = root / 'docs' / 'phase-0' / 'licence-todo.csv'
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    columns = ['work_slug', 'priority', 'file_name', 'role', 'width', 'height', 'auto_issues', 'suggested_action',
               'source_url', 'author', 'license', 'license_version', 'attribution_text', 'license_verified', 'your_notes']
    with csv_path.open('w', encoding='utf-8-sig', newline='') as fh:
        writer = csv.DictWriter(fh, fieldnames=columns, extrasaction='ignore')
        writer.writeheader()
        for i, w in enumerate(report['works'], 1):
            for r in w['regRows']:
                if is_verified(r.get('license_verified')):
                    continue
                writer.writerow({**r, 'priority': i})
    written.append(str(csv_path))
    return written


# ---- review (consistency self-check) -------------------------------------------------

def review_flags(root: Path, report: dict) -> list[dict]:
    flags: list[dict] = []
    for w in report['works']:
        slug = w['slug']
        unresolved = open_claims(w['claimRows'])
        if w['published'] and unresolved:
            flags.append({'slug': slug, 'level': 'high', 'flag': 'published-with-open-claims', 'detail': f"{len(unresolved)} unresolved claim(s) but meta says published+verified"})
        if w['published'] and not w['faMdx']:
            flags.append({'slug': slug, 'level': 'high', 'flag': 'published-without-body', 'detail': 'no fa.mdx'})
        for c in w['claimRows']:
            if c['source'].upper() not in ('TODO', '') and c['conf'] == 'unverified':
                flags.append({'slug': slug, 'level': 'warn', 'flag': 'source-without-confidence', 'detail': f"claim {c['n']} has a source but confidence 'unverified'"})
            if c['conf'] not in ('unverified',) and c['source'].upper() in ('TODO', ''):
                flags.append({'slug': slug, 'level': 'high', 'flag': 'confidence-without-source', 'detail': f"claim {c['n']} is '{c['conf']}' but has no source"})
        for r in w['regRows']:
            name = r.get('file_name')
            if is_verified(r.get('license_verified')):
                if not (r.get('license') or '').strip():
                    flags.append({'slug': slug, 'level': 'high', 'flag': 'verified-without-licence', 'detail': f'{name}: license_verified=yes but license is empty'})
                if not (r.get('source_url') or '').strip() and not (r.get('author') or '').strip():
                    flags.append({'slug': slug, 'level': 'warn', 'flag': 'verified-without-source', 'detail': f'{name}: verified but no source_url/author'})
            else:
                lic = (r.get('license') or '').strip()
                if lic and lic not in ALLOWED:
                    flags.append({'slug': slug, 'level': 'warn', 'flag': 'licence-not-allowed', 'detail': f"{name}: license '{lic}' is not one of {', '.join(ALLOWED)}"})
                if (r.get('source_url') or '').strip() and (r.get('author') or '').strip() and lic:
                    flags.append({'slug': slug, 'level': 'info', 'flag': 'ready-to-verify', 'detail': f'{name}: source+author+licence are filled — open the page and set license_verified=yes'})
            if r.get('status') == 'approved' and 'low-res' in (r.get('auto_issues') or ''):
                flags.append({'slug': slug, 'level': 'warn', 'flag': 'approved-low-res', 'detail': f"{name}: approved but flagged low-res"})
    order = {'high': 0, 'warn': 1, 'info': 2}
    flags.sort(key=lambda f: (order.get(f['level'], 3), f['slug'], f['flag']))
    return flags


def review_markdown(flags: list[dict]) -> str:
    by_level: dict[str, int] = {}
    for f in flags:
        by_level[f['level']] = by_level.get(f['level'], 0) + 1
    lines = [
        '# بررسی انسجام ثبت محتوا (REVIEW-FLAGS)',
        '',
        f"تولید با `python3 scripts/content-accelerate.py review`. **{len(flags)}** نشانه "
        f"(high: {by_level.get('high', 0)} · warn: {by_level.get('warn', 0)} · info: {by_level.get('info', 0)}).",
        '',
        'این بررسی تناقض‌های **داده‌ای** را پیدا می‌کند (مثلاً «تأییدشده ولی بدون مجوز»)، نه صحت تاریخی. '
        'هیچ‌چیز را اصلاح یا تأیید نمی‌کند.',
        '',
    ]
    if not flags:
        lines.append('هیچ نشانه‌ای پیدا نشد.')
    else:
        icon = {'high': '⛔', 'warn': '⚠️', 'info': 'ℹ️'}
        lines += ['| سطح | اثر | نشانه | جزئیات |', '|---|---|---|---|']
        for f in flags:
            lines.append(f"| {icon.get(f['level'], '•')} {f['level']} | {f['slug']} | `{f['flag']}` | {f['detail']} |")
    lines += ['', 'مرجع: `docs/content-work/README.fa.md` · `docs/phase-5/READY-SIM.md`.', '']
    return '\n'.join(lines)


# ---- CLI -----------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', nargs='?', default='all', choices=['simulate', 'batch', 'review', 'all'])
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--stdout', action='store_true', help='print instead of writing the markdown report(s)')
    args = parser.parse_args(argv)

    report = collect(args.root)
    files: list[str] = []

    if args.command in ('simulate', 'all'):
        text = simulate_markdown(report)
        if args.stdout:
            print(text)
        else:
            path = args.root / 'docs' / 'phase-5' / 'READY-SIM.md'
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding='utf8')
            files.append(str(path))

    if args.command in ('batch', 'all'):
        files += write_batch(args.root, report)

    if args.command in ('review', 'all'):
        text = review_markdown(review_flags(args.root, report))
        if args.stdout:
            print(text)
        else:
            path = args.root / 'docs' / 'phase-5' / 'REVIEW-FLAGS.md'
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding='utf8')
            files.append(str(path))

    for f in files:
        try:
            rel = Path(f).relative_to(args.root)
        except ValueError:
            rel = Path(f)
        print('written', rel.as_posix())
    if args.stdout:
        print(f'\nREADY: {report["totals"]["ready"]}/{report["totals"]["works"]} · backlog cost {report["totals"]["backlogCost"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())