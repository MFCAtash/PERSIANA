#!/usr/bin/env python3
"""Second user-test round — aggregate the session log into a report and a go/no-go.

    python3 scripts/user-test-report.py                 # docs/design/user-test-2/{sessions.csv -> REPORT.md}
    python3 scripts/user-test-report.py --stdout         # print, write nothing
    python3 scripts/user-test-report.py --csv docs/design/user-test/findings-template.csv
    python3 scripts/user-test-report.py --gate           # exit 1 unless the round-2 exit criteria are met

It reads a CSV with one row per (participant × task). Only three columns are required — `task`,
`success` and (optionally) `severity` — so it also accepts the round-1 file unchanged. The script never
edits the CSV and never invents findings; with an empty log it says "not run yet" instead of guessing.

Exit criteria (keep in one place; argue with them here, not in prose):
  * every task answered by at least MIN_PER_TASK participants;
  * overall success score (yes = 1, partial = 0.5) at least SUCCESS_TARGET;
  * no open issue at or above BLOCKER_SEVERITY (status not in {fixed, wontfix}).
"""
from __future__ import annotations

import argparse
import csv
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

MIN_PER_TASK = 2
SUCCESS_TARGET = 0.8
BLOCKER_SEVERITY = 3
SUCCESS_SCORE = {'yes': 1.0, 'partial': 0.5, 'no': 0.0, 'y': 1.0, 'n': 0.0, 'بله': 1.0, 'خیر': 0.0}
CLOSED = {'fixed', 'wontfix', 'closed', 'done', 'rejected'}


def number(value, cast=float, default=0.0):
    try:
        return cast(str(value).strip())
    except (TypeError, ValueError):
        return default


def load(csv_path: Path) -> list[dict]:
    if not csv_path.exists():
        return []
    with csv_path.open(encoding='utf-8-sig', newline='') as fh:
        return [row for row in csv.DictReader(fh) if str(row.get('task') or '').strip()]


def score_of(success: str) -> float | None:
    return SUCCESS_SCORE.get(str(success or '').strip().lower())


def aggregate(rows: list[dict]) -> dict:
    tasks: dict[str, dict] = {}
    devices, langs, themes = {}, {}, {}
    blockers: list[dict] = []
    scored: list[float] = []

    def bump(bucket, key):
        key = (key or '—').strip() or '—'
        bucket[key] = bucket.get(key, 0) + 1

    for row in rows:
        task = str(row.get('task')).strip()
        entry = tasks.setdefault(task, {'n': 0, 'yes': 0, 'partial': 0, 'no': 0, 'seconds': [], 'scores': [], 'severities': []})
        entry['n'] += 1
        s = score_of(row.get('success'))
        if s is None:
            entry['no'] += 1
        else:
            scored.append(s)
            entry['scores'].append(s)
            entry['yes' if s == 1.0 else 'partial' if s == 0.5 else 'no'] += 1
        secs = number(row.get('seconds'), float, None)
        if secs:
            entry['seconds'].append(secs)
        severity = number(row.get('severity'), int, 0)
        entry['severities'].append(severity)
        status = str(row.get('status') or '').strip().lower()
        if severity >= BLOCKER_SEVERITY and status not in CLOSED:
            blockers.append({'task': task, 'participant': row.get('participant'), 'severity': severity, 'quote': row.get('quote'), 'status': row.get('status')})
        bump(devices, row.get('device'))
        bump(langs, row.get('lang'))
        bump(themes, row.get('theme'))

    for value in tasks.values():
        value['rate'] = round(sum(value['scores']) / len(value['scores']), 3) if value['scores'] else 0.0
        value['median_seconds'] = round(statistics.median(value['seconds']), 1) if value['seconds'] else None
        value['max_severity'] = max(value['severities']) if value['severities'] else 0

    overall = round(sum(scored) / len(scored), 3) if scored else 0.0
    criteria = {
        'min_per_task': all(v['n'] >= MIN_PER_TASK for v in tasks.values()) if tasks else False,
        'success_ok': overall >= SUCCESS_TARGET,
        'no_blockers': not blockers,
    }
    return {
        'rows': len(rows),
        'participants': len({str(r.get('participant') or '').strip() for r in rows if str(r.get('participant') or '').strip()}),
        'tasks': tasks,
        'overall': overall,
        'blockers': blockers,
        'devices': devices,
        'langs': langs,
        'themes': themes,
        'criteria': criteria,
        'passes': bool(tasks) and all(criteria.values()),
    }


def _breakdown(title: str, bucket: dict) -> list[str]:
    if not bucket:
        return []
    inside = ' · '.join(f'{k}: {v}' for k, v in sorted(bucket.items(), key=lambda kv: (-kv[1], kv[0])))
    return ['', f'**{title}:** {inside}']


def markdown(report: dict, source: str) -> str:
    lines = [
        '# گزارش آزمون کاربری — دور دوم (تولید خودکار)',
        '',
        f"منبع: `{source}` · تولید با `python3 scripts/user-test-report.py`.",
        '',
    ]
    if not report['rows']:
        lines += [
            '**هنوز اجرا نشده.** هیچ ردیفی در فایل جلسه‌ها نیست. تا زمانی که برگه‌ها با دادهٔ واقعی پر نشوند،',
            'این گزارش عمداً خالی می‌ماند و هیچ‌چیز «قبول‌شده» شمرده نمی‌شود.',
            '',
            'برای اجرا: `docs/design/user-test-2/README.md` → سپس `python3 scripts/user-test-report.py`.',
            '',
        ]
        return '\n'.join(lines)

    c = report['criteria']
    lines += [
        f"**{report['participants']}** شرکت‌کننده · **{report['rows']}** ردیف · امتیاز کلی موفقیت: **{report['overall']:.0%}**.",
        '',
        f"- هر تکلیف ≥ {MIN_PER_TASK} پاسخ: {'✅' if c['min_per_task'] else '⛔'}",
        f"- موفقیت کلی ≥ {SUCCESS_TARGET:.0%}: {'✅' if c['success_ok'] else '⛔'}",
        f"- هیچ مسئلهٔ باز با شدت ≥ {BLOCKER_SEVERITY}: {'✅' if c['no_blockers'] else '⛔'}",
        '',
        f"## نتیجه: {'✅ می‌توان بست' if report['passes'] else '⛔ هنوز نه'}",
        '',
        '| تکلیف | n | yes/partial/no | امتیاز | میانهٔ ثانیه | بدترین شدت |',
        '|---|---|---|---|---|---|',
    ]
    for task, v in sorted(report['tasks'].items()):
        lines.append(f"| {task} | {v['n']} | {v['yes']}/{v['partial']}/{v['no']} | {v['rate']:.0%} | {v['median_seconds'] if v['median_seconds'] is not None else '—'} | {v['max_severity']} |")

    if report['blockers']:
        lines += ['', f"### مسدودکننده‌ها (شدت ≥ {BLOCKER_SEVERITY} و باز)", '', '| تکلیف | شرکت‌کننده | شدت | وضعیت | نقل‌قول |', '|---|---|---|---|---|']
        for b in sorted(report['blockers'], key=lambda b: -b['severity']):
            lines.append(f"| {b['task']} | {b['participant']} | {b['severity']} | {b['status'] or '—'} | {(b['quote'] or '—')} |")

    lines += _breakdown('دستگاه', report['devices'])
    lines += _breakdown('زبان', report['langs'])
    lines += _breakdown('تم', report['themes'])
    lines += [
        '',
        '## معنا',
        '',
        '- امتیاز موفقیت: `yes`=۱، `partial`=۰٫۵، `no`=۰. این سنجه **آزمون‌پذیر** است؛ «حس خوب» نیست.',
        '- شدت: ۰ = مانع نبود، ۴ = مانع کامل. هر مسئلهٔ باز با شدت ≥ ۳ پیش از بستن دور دوم باید رفع شود.',
        '- این گزارش هیچ‌چیز را «طراحی‌شده» نمی‌کند؛ فقط یافته‌ها را جمع می‌زند. یافته‌ها در `sessions.csv` می‌مانند.',
        '',
    ]
    return '\n'.join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--csv', type=Path, default=ROOT / 'docs/design/user-test-2/sessions.csv')
    parser.add_argument('--md', type=Path, default=ROOT / 'docs/design/user-test-2/REPORT.md')
    parser.add_argument('--stdout', action='store_true')
    parser.add_argument('--gate', action='store_true')
    args = parser.parse_args(argv)

    report = aggregate(load(args.csv))
    text = markdown(report, str(args.csv.relative_to(ROOT)) if str(args.csv).startswith(str(ROOT)) else str(args.csv))

    if args.stdout:
        print(text)
    else:
        args.md.parent.mkdir(parents=True, exist_ok=True)
        args.md.write_text(text, encoding='utf8')
        print(f"written {args.md.relative_to(ROOT) if str(args.md).startswith(str(ROOT)) else args.md}")

    if args.gate and not report['passes']:
        print('user-test: round 2 has not passed its exit criteria', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
