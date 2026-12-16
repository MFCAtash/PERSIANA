#!/usr/bin/env python3
"""Tests for scripts/user-test-report.py (stdlib unittest, no network, no database).

    python3 scripts/test-user-test-report.py

Builds synthetic session logs in a temp dir so the aggregation, the success score, the blocker rule and the
gate are proven without any real participants, and asserts the empty log is reported honestly ("not run").
"""
from __future__ import annotations

import csv
import importlib.util
import io
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load_module():
    spec = importlib.util.spec_from_file_location('user_test_report', HERE / 'user-test-report.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


report = load_module()
COLUMNS = ['participant', 'device', 'lang', 'theme', 'task', 'success', 'seconds', 'errors', 'severity', 'confidence', 'quote', 'fix_owner', 'status']


class ReportTests(unittest.TestCase):
    def rows_to_csv(self, rows: list[dict]) -> Path:
        path = Path(tempfile.mkdtemp(prefix='persiana-utest-')) / 'sessions.csv'
        with path.open('w', encoding='utf-8-sig', newline='') as fh:
            writer = csv.DictWriter(fh, fieldnames=COLUMNS)
            writer.writeheader()
            for row in rows:
                writer.writerow({**{c: '' for c in COLUMNS}, **row})
        return path

    def test_empty_log_is_honest_and_does_not_pass(self):
        agg = report.aggregate([])
        self.assertEqual(agg['rows'], 0)
        self.assertFalse(agg['passes'])
        text = report.markdown(agg, 'x.csv')
        self.assertIn('هنوز اجرا نشده', text)
        self.assertIn('قبول‌شده', text)

    def test_success_score_treats_partial_as_half(self):
        self.assertEqual(report.score_of('yes'), 1.0)
        self.assertEqual(report.score_of('partial'), 0.5)
        self.assertEqual(report.score_of('no'), 0.0)
        self.assertIsNone(report.score_of('maybe'))

    def test_aggregation_per_task_and_overall(self):
        rows = [
            {'task': 't1', 'success': 'yes', 'seconds': '100', 'severity': '0', 'participant': 'P1', 'device': 'phone', 'lang': 'fa', 'theme': 'Dark Luxury'},
            {'task': 't1', 'success': 'partial', 'seconds': '200', 'severity': '1', 'participant': 'P2', 'device': 'desktop', 'lang': 'en', 'theme': 'Editorial'},
            {'task': 't2', 'success': 'no', 'seconds': '300', 'severity': '4', 'participant': 'P2', 'device': 'desktop', 'lang': 'en', 'theme': 'Editorial', 'status': 'open'},
        ]
        agg = report.aggregate(rows)
        self.assertEqual(agg['rows'], 3)
        self.assertEqual(agg['participants'], 2)
        self.assertAlmostEqual(agg['tasks']['t1']['rate'], 0.75)
        self.assertEqual(agg['tasks']['t1']['median_seconds'], 150.0)
        self.assertAlmostEqual(agg['overall'], (1.0 + 0.5 + 0.0) / 3)
        self.assertEqual(len(agg['blockers']), 1)
        self.assertFalse(agg['criteria']['min_per_task'])  # t2 has only one participant
        self.assertFalse(agg['criteria']['no_blockers'])

    def test_a_closed_high_severity_issue_is_not_a_blocker(self):
        rows = [{'task': 't1', 'success': 'yes', 'severity': '4', 'participant': 'P1', 'status': 'fixed'}]
        agg = report.aggregate(rows)
        self.assertEqual(agg['blockers'], [])
        self.assertTrue(agg['criteria']['no_blockers'])

    def test_gate_passes_only_when_all_three_criteria_hold(self):
        good = []
        for task in ('t1', 't2'):
            for i in range(2):
                good.append({'task': task, 'success': 'yes', 'severity': '0', 'participant': f'P{i}', 'device': 'phone', 'lang': 'fa', 'theme': 'Dark Luxury'})
        agg = report.aggregate(good)
        self.assertTrue(agg['passes'])
        text = report.markdown(agg, 'good.csv')
        self.assertIn('می‌توان بست', text)

    def test_missing_severity_and_theme_columns_are_tolerated(self):
        rows = [{'task': 't1', 'success': 'yes', 'participant': 'P1'}]  # no severity/theme/device
        agg = report.aggregate(rows)
        self.assertEqual(agg['tasks']['t1']['max_severity'], 0)
        self.assertIn('—', report.markdown(agg, 'round1.csv'))

    def test_cli_writes_a_report_and_gate_exits_one_on_empty(self):
        path = self.rows_to_csv([])
        out = path.parent / 'REPORT.md'
        self.assertEqual(report.main(['--csv', str(path), '--md', str(out)]), 0)
        self.assertTrue(out.exists())
        self.assertIn('هنوز اجرا نشده', out.read_text(encoding='utf8'))
        self.assertEqual(report.main(['--csv', str(path), '--md', str(out), '--gate']), 1)

    def test_cli_gate_exits_zero_on_a_passing_log(self):
        rows = [{'task': 't1', 'success': 'yes', 'severity': '0', 'participant': 'P1'}, {'task': 't1', 'success': 'yes', 'severity': '0', 'participant': 'P2'}]
        path = self.rows_to_csv(rows)
        buffer, saved = io.StringIO(), sys.stdout
        sys.stdout = buffer
        try:
            code = report.main(['--csv', str(path), '--md', str(path.parent / 'R.md'), '--gate'])
        finally:
            sys.stdout = saved
        self.assertEqual(code, 0)

    def test_the_round2_tasks_file_lists_six_tasks_with_criteria(self):
        tasks = HERE.parent / 'docs' / 'design' / 'user-test-2' / 'tasks.csv'
        self.assertTrue(tasks.exists())
        with tasks.open(encoding='utf-8-sig', newline='') as fh:
            rows = list(csv.DictReader(fh))
        self.assertEqual(len(rows), 6)
        for row in rows:
            self.assertTrue(row['task_id'])
            self.assertTrue(row['success_criteria'])
            self.assertTrue(int(row['max_seconds']) > 0)


if __name__ == '__main__':
    sys.exit(unittest.main(verbosity=2))
