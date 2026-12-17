#!/usr/bin/env python3
"""Release readiness — one honest go/no-go report across content, claims, coordinates and licences.

    python3 scripts/release-readiness.py              # markdown to stdout
    python3 scripts/release-readiness.py --md         # also write docs/release/READINESS.md
    python3 scripts/release-readiness.py --json       # machine-readable
    python3 scripts/release-readiness.py --gate       # exit 1 unless the deploy gate would pass
    python3 scripts/release-readiness.py --gate=mvp   # exit 1 unless >= 3 published works are READY
    python3 scripts/release-readiness.py --gate=release  # exit 1 unless every work is READY + geo verified
    python3 scripts/release-readiness.py --root=/tmp/x   # inspect another tree (tests)

It reads only content/heritage/* and never changes a file or marks anything verified. A work is READY
with the same four rules as scripts/content-queue.py (claims resolved, fa.mdx, published+verified, every
approved image licensed). The gates now match `apps/web/scripts/release-check.ts` exactly:

  MVP gate      >= 3 *published* works READY          (phase-5 exit criterion; content:release --gate=mvp)
  release gate  every work READY + _geo.yaml verified (deploy gate; content:release --gate=release)
  deploy gate   MVP and release together              (what deploy-production blocks on)

Coordinates verified is a *release* criterion, not an MVP one. `deploy-production` runs both content
gates and chooses the final one with the repository variable CONTENT_GATE (default: release). See
docs/content-work/README.fa.md.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
HERITAGE = 'content/heritage'
MVP_REQUIRED = 3


def load_yaml(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return yaml.safe_load(path.read_text(encoding='utf8')) or {}
    except yaml.YAMLError:
        return {}


def claims(work_dir: Path) -> list[dict]:
    """Same parser as scripts/content-queue.py / claims-queue.py (verbatim rows from facts.md)."""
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
            rows.append({
                'id': int(match.group(1)),
                'claim': cells[0],
                'source': cells[2],
                'confidence': cells[3].lower(),
                'high': cells[4].startswith('H') if len(cells) > 4 else False,
            })
    return rows


def work_status(root: Path, slug: str) -> dict:
    heritage = root / HERITAGE
    work_dir = heritage / slug
    meta = load_yaml(work_dir / 'meta.yaml')
    media = load_yaml(work_dir / 'media.yaml')
    all_claims = claims(work_dir)
    unresolved = [c for c in all_claims if c['source'].upper() in ('TODO', '') or c['confidence'] == 'unverified']
    images = [i for i in (media.get('images') or []) if i.get('status') == 'approved']
    unlicensed = [i for i in images if not i.get('license_verified')]
    fa_mdx = (work_dir / 'fa.mdx').exists()
    en = (work_dir / 'en.mdx').exists() or (work_dir / 'en.draft.md').exists()
    published = meta.get('status') == 'published'
    verified = meta.get('verified') is True

    blockers: list[str] = []
    if unresolved:
        blockers.append(f"{len(unresolved)}/{len(all_claims)} claims unresolved ({sum(1 for c in unresolved if c['high'])} high-priority)")
    if not fa_mdx:
        blockers.append('no fa.mdx (promote after claims are resolved: scripts/content-promote.py)')
    if not published or not verified:
        blockers.append(f'meta: status={meta.get("status")}, verified={meta.get("verified")}')
    if unlicensed:
        blockers.append(f'{len(unlicensed)}/{len(images)} approved images without a verified licence')

    return {
        'slug': slug,
        'name': meta.get('name_fa') or slug,
        'order': meta.get('intake_order', 99),
        'claims': len(all_claims),
        'open': len(unresolved),
        'highOpen': sum(1 for c in unresolved if c['high']),
        'images': len(images),
        'unlicensed': len(unlicensed),
        'faMdx': fa_mdx,
        'en': en,
        'status': meta.get('status'),
        'verified': verified,
        'readiness': None,
        'ready': not blockers,
        'blockers': blockers,
    }


def collect(root: Path) -> dict:
    heritage = root / HERITAGE
    pilot = load_yaml(heritage / '_pilot.yaml')
    worked = pilot.get('works') or []
    slugs = [w['slug'] for w in worked if isinstance(w, dict) and w.get('slug')]
    if not slugs:
        slugs = sorted(p.name for p in heritage.iterdir() if p.is_dir() and (p / 'meta.yaml').exists()) if heritage.exists() else []

    geo = load_yaml(heritage / '_geo.yaml')
    coordinates_verified = geo.get('verified') is True

    order = {w['slug']: w.get('order', 99) for w in worked if isinstance(w, dict) and w.get('slug')}
    works = [work_status(root, slug) for slug in slugs]
    for work in works:
        work['order'] = order.get(work['slug'], work['order'])
    works.sort(key=lambda w: (w['order'], w['slug']))
    for index, work in enumerate(works, 1):
        work['readiness'] = index

    ready = [w for w in works if w['ready']]
    totals = {
        'works': len(works),
        'ready': len(ready),
        'published': sum(1 for w in works if w['status'] == 'published'),
        'claims': sum(w['claims'] for w in works),
        'open': sum(w['open'] for w in works),
        'highOpen': sum(w['highOpen'] for w in works),
        'images': sum(w['images'] for w in works),
        'unlicensed': sum(w['unlicensed'] for w in works),
    }

    ready_published = [w['slug'] for w in works if w['ready'] and w['status'] == 'published']
    mvp_pass = len(ready_published) >= MVP_REQUIRED
    release_reasons: list[str] = []
    if not coordinates_verified:
        release_reasons.append('_geo.yaml verified is false (approximate coordinates)')
    not_ready = [w['slug'] for w in works if not w['ready']]
    if not_ready:
        release_reasons.append(f'{len(not_ready)} of {len(works)} works are not READY (the release gate checks every work)')

    gate = {
        'mvp': {'required': MVP_REQUIRED, 'ready': len(ready_published), 'published': totals['published'], 'pass': mvp_pass},
        'release': {'pass': not release_reasons, 'reasons': release_reasons},
        'deploy': mvp_pass and not release_reasons,
    }
    return {
        'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'root': str(root),
        'coordinatesVerified': coordinates_verified,
        'totals': totals,
        'gate': gate,
        'works': works,
    }


def markdown(report: dict) -> str:
    t = report['totals']
    g = report['gate']
    lines = [
        '# آمادگی انتشار (تولید خودکار)',
        '',
        'اجرا: `npm run release:readiness`  ·  نسخهٔ ماشینی: `npm run release:readiness -- --json`  ·  دروازه: `npm run release:readiness:gate` (`--gate=mvp` یا `--gate=release`)',
        '',
        f"**{t['ready']} از {t['works']} اثر READY** · claims باز: {t['open']} از {t['claims']} ({t['highOpen']} اولویت H) · تصاویر بدون مجوز تأییدشده: {t['unlicensed']} از {t['images']} · مختصات تأییدشده: {'بله' if report['coordinatesVerified'] else 'خیر'}",
        '',
        '## دو دروازهٔ متفاوت',
        '',
        '| دروازه | شرط | ابزار | وضعیت |',
        '|---|---|---|---|',
        f"| MVP (خروجی فاز ۵) | ≥ {MVP_REQUIRED} اثر **منتشرشده** READY | `content:release --gate=mvp` + `content-queue --mvp` | {'✅ عبور' if g['mvp']['pass'] else '⛔ ناموفق'} |",
        f"| release (استقرار) | همهٔ {t['works']} اثر READY + `_geo.yaml` تأییدشده | `content:release --gate=release` | {'✅ عبور' if g['release']['pass'] else '⛔ ناموفق'} |",
        '',
    ]
    if not g['release']['pass']:
        lines += ['دلایل دروازهٔ release:', ''] + [f'- {r}' for r in g['release']['reasons']] + ['']
    lines += [
        '> **قاعدهٔ اجراشده (۲۰۲۶-۱۲-۱۶):** `apps/web/scripts/release-check.ts` دو حالت دارد. `--gate=mvp` فقط آثار `status: published` را می‌سنجد و با ۳ اثر READY سبز می‌شود (همان معیار `content-queue --mvp`)؛ `--gate=release` (پیش‌فرض) همان دروازهٔ سخت است: همهٔ ۱۰ اثر + `_geo.yaml`. `deploy-production` هر دو گیت محتوا را اجرا می‌کند و حالت نهایی را متغیر مخزن `CONTENT_GATE` تعیین می‌کند (`release` پیش‌فرض؛ برای انتشار MVP آن را `mvp` بگذارید). مختصات تأییدشده شرط **release** است، نه MVP؛ نقشه موقعیت تقریبی را خودش تقریبی نشان می‌دهد.',
        '',
        '## وضعیت هر اثر',
        '',
        '| # | اثر | claims باز | تصاویر بدون مجوز | fa.mdx | en | وضعیت meta | READY |',
        '|---|---|---|---|---|---|---|---|',
    ]
    for w in report['works']:
        lines.append(
            f"| {w['readiness']} | {w['slug']} — {w['name']} | {w['open']}/{w['claims']} ({w['highOpen']}) | "
            f"{w['unlicensed']}/{w['images']} | {'yes' if w['faMdx'] else 'no'} | {'yes' if w['en'] else 'no'} | "
            f"{w['status'] or '—'} / {'✓' if w['verified'] else '✗'} | {'YES' if w['ready'] else 'no'} |"
        )
    lines += ['', '## اقدام بعدی هر اثر (مسدودکننده‌ها)', '']
    any_blocked = False
    for w in report['works']:
        if w['ready']:
            continue
        any_blocked = True
        lines.append(f"### {w['slug']}")
        lines += [f'- {b}' for b in w['blockers']]
        lines.append('')
    if not any_blocked:
        lines.append('- هیچ اثری مسدود نیست.')
    lines += [
        '',
        '## ترتیب پیشنهادی (کم‌هزینه‌ترین شروع)',
        '',
        '۱) `npm run license:export` → پرکردن `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`',
        '۲) `npm run content:claims` → پرکردن Source/Confidence در `facts.md` → `npm run content:promote -- <slug>`',
        '۳) `npm run content:queue` → `npm run release:readiness` (این گزارش) → `npm run release:readiness:gate`',
        '',
        '> این فایل هیچ‌چیز را تأیید نمی‌کند؛ فقط واقعیت فایل‌ها را گزارش می‌دهد. تأیید ادعا و مجوز فقط با بازکردن صفحهٔ منبع توسط مالک.',
        '',
    ]
    return '\n'.join(lines)


def main(argv: list[str] | None = None) -> int:
    # Persian output (and --json) must not crash on Windows consoles whose default encoding is not UTF-8.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, 'reconfigure'):
            try:
                stream.reconfigure(encoding='utf-8')
            except (OSError, ValueError):
                pass
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--root', type=Path, default=ROOT, help='repository root (default: the one containing this script)')
    parser.add_argument('--out', type=Path, help='markdown output (default: <root>/docs/release/READINESS.md with --md)')
    parser.add_argument('--md', action='store_true', help='write the markdown report to disk')
    parser.add_argument('--json', action='store_true', help='print JSON instead of markdown')
    parser.add_argument('--gate', nargs='?', const='deploy', choices=['deploy', 'mvp', 'release'], default=None,
                        help='exit 1 unless the chosen gate passes (deploy|mvp|release; default deploy)')
    args = parser.parse_args(argv)

    report = collect(args.root)
    text = markdown(report)
    if args.md:
        out = args.out or (args.root / 'docs' / 'release' / 'READINESS.md')
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text + '\n', encoding='utf8')
        print(f'written {out}')
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=1))
    elif not args.md:
        print(text)

    if args.gate:
        mode = args.gate
        passed = report['gate']['mvp']['pass'] if mode == 'mvp' else report['gate']['release']['pass'] if mode == 'release' else report['gate']['deploy']
        if not passed:
            print(f'\nrelease-readiness: {mode.upper()} GATE FAIL', file=sys.stderr)
            return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())