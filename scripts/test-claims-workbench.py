#!/usr/bin/env python3
"""Tests for scripts/claims-workbench.py (stdlib unittest; no network, no repository writes).

    python3 scripts/test-claims-workbench.py

Every case builds a throwaway root in a temporary directory, so the suite proves the fail-closed
rules (source/date/confidence), the byte-preserving rewrite, the timestamped backup, the audit log
and the batch (CSV) atomicity without ever touching a real facts.md.
"""
from __future__ import annotations

import importlib.util
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def load_module(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


cw = load_module(HERE / 'claims-workbench.py', 'claims_workbench')

HEADER = (
    '| # | ادعا (طبق متن دریافتی) | بخش متن | منبع | اطمینان | یادداشت |\n'
    '|---|---|---|---|---|---|\n'
)
ROW_OPEN = '| 1 | یک ادعای باز | شناسنامه | TODO | unverified | H: بازه تاریخ |\n'
ROW_OPEN2 = '| 2 | ادعای باز دوم | تاریخچه |  | unverified |  |\n'
ROW_DONE = '| 3 | ادعای بسته | زبان‌شناسی | https://whc.unesco.org/en/list/1222/ (accessed 2026-01-01) | confirmed |  |\n'


def make_root(slug: str = 'bisotun', *, rows: str = ROW_OPEN + ROW_OPEN2 + ROW_DONE, newline: str = '\n') -> Path:
    root = Path(tempfile.mkdtemp(prefix='persiana-claims-'))
    d = root / 'content' / 'heritage' / slug
    d.mkdir(parents=True)
    text = ('---\nwork: ' + slug + '\n---\n\n# facts\n\n') + HEADER + rows
    (d / 'facts.md').write_bytes(text.replace('\n', newline).encode('utf-8'))
    return root


def facts(root: Path, slug: str = 'bisotun') -> str:
    return (root / 'content' / 'heritage' / slug / 'facts.md').read_text(encoding='utf-8')


class ParsingTests(unittest.TestCase):
    def test_split_cells_honours_escaped_pipe(self):
        self.assertEqual(cw.split_cells('| a | b\\|c | d |'), ['a', 'b|c', 'd'])

    def test_parse_rows_finds_numbered_claim_rows_only(self):
        root = make_root()
        lines = facts(root).splitlines(keepends=True)
        rows = cw.parse_rows(lines)
        self.assertEqual([r['n'] for r in rows], [1, 2, 3])
        self.assertEqual(len(rows[0]['cells']), 5)

    def test_claim_state_flags_open_claims(self):
        open_row = cw.claim_state(cw.parse_rows(['| 1 | c | s | TODO | unverified | H: x |\n'])[0]['cells'])
        self.assertTrue(open_row['open'])
        self.assertTrue(open_row['high'])
        empty_source = cw.claim_state(cw.parse_rows(['| 2 | c | s |  | unverified |  |\n'])[0]['cells'])
        self.assertTrue(empty_source['open'])
        done = cw.claim_state(cw.parse_rows(['| 3 | c | s | https://x.org (accessed 2026-01-01) | confirmed |  |\n'])[0]['cells'])
        self.assertFalse(done['open'])


class ValidationTests(unittest.TestCase):
    def test_source_rejects_empty_placeholder_and_non_http(self):
        self.assertIsNotNone(cw.validate_source(''))
        self.assertIsNotNone(cw.validate_source('TODO https://x.org'))
        self.assertIsNotNone(cw.validate_source('ftp://x.org/a'))
        self.assertIsNotNone(cw.validate_source('https://example.org/a'))
        self.assertIsNotNone(cw.validate_source('https://localhost/a'))
        self.assertIsNotNone(cw.validate_source('https://nodot/a'))

    def test_source_accepts_a_real_page(self):
        self.assertIsNone(cw.validate_source('https://whc.unesco.org/en/list/1222/'))

    def test_date_rules(self):
        self.assertIsNotNone(cw.validate_date('2026/01/01'))
        self.assertIsNotNone(cw.validate_date('2026-13-40'))
        self.assertIsNotNone(cw.validate_date('1980-01-01'))
        self.assertIsNotNone(cw.validate_date('2999-01-01'))
        self.assertIsNone(cw.validate_date('2026-01-01'))

    def test_confidence_rejects_unverified_and_unknown(self):
        self.assertIsNotNone(cw.validate_confidence('unverified'))
        self.assertIsNotNone(cw.validate_confidence('certain'))
        for value in cw.CONFIDENCE:
            self.assertIsNone(cw.validate_confidence(value))

    def test_note_rejects_placeholder(self):
        self.assertIsNotNone(cw.validate_note('TBD'))
        self.assertIsNone(cw.validate_note('نسبت‌دهی به روایت داریوش'))


class ApplyTests(unittest.TestCase):
    def test_dry_run_changes_nothing(self):
        root = make_root()
        before = facts(root)
        result = cw.apply_verification(root, 'bisotun', 1, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'confirmed', None, dry_run=True)
        self.assertTrue(result['dry_run'])
        self.assertIn('accessed 2026-01-01', result['after']['source'])
        self.assertEqual(facts(root), before)
        self.assertFalse((root / 'docs' / 'content-work' / 'audit.jsonl').exists())

    def test_verify_rewrites_one_row_and_preserves_the_rest(self):
        root = make_root()
        before = facts(root)
        result = cw.apply_verification(root, 'bisotun', 1, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'probable', 'نسبت‌دهی حفظ شود')
        after = facts(root)
        self.assertIn('https://whc.unesco.org/en/list/1222/ (accessed 2026-01-01)', after)
        self.assertIn('| probable |', after)
        self.assertIn('نسبت‌دهی حفظ شود', after)
        # The other rows and the preamble are byte-identical: undo the single edit to recover the original.
        normalized = after.replace('| 1 | یک ادعای باز | شناسنامه | https://whc.unesco.org/en/list/1222/ (accessed 2026-01-01) | probable | نسبت‌دهی حفظ شود |',
                                   '| 1 | یک ادعای باز | شناسنامه | TODO | unverified | H: بازه تاریخ |')
        self.assertEqual(normalized, before)
        self.assertNotEqual(result['sha256_before'], result['sha256_after'])

    def test_verify_writes_backup_and_audit_line(self):
        root = make_root()
        result = cw.apply_verification(root, 'bisotun', 1, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'confirmed', None)
        backup = root / result['backup']
        self.assertTrue(backup.is_file())
        self.assertEqual(backup.read_text(encoding='utf-8'), facts(root).replace(
            '| 1 | یک ادعای باز | شناسنامه | https://whc.unesco.org/en/list/1222/ (accessed 2026-01-01) | confirmed | H: بازه تاریخ |',
            '| 1 | یک ادعای باز | شناسنامه | TODO | unverified | H: بازه تاریخ |'))
        audit = root / 'docs' / 'content-work' / 'audit.jsonl'
        entries = [json.loads(line) for line in audit.read_text(encoding='utf-8').splitlines()]
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]['action'], 'verify-claim')
        self.assertEqual(entries[0]['claim'], 1)
        self.assertEqual(entries[0]['after']['confidence'], 'confirmed')

    def test_refuses_already_resolved_claim_without_force(self):
        root = make_root()
        with self.assertRaises(SystemExit):
            cw.apply_verification(root, 'bisotun', 3, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'confirmed', None)
        # --force allows a deliberate correction.
        cw.apply_verification(root, 'bisotun', 3, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'disputed', None, force=True)

    def test_refuses_unknown_claim_and_unknown_work(self):
        root = make_root()
        with self.assertRaises(SystemExit):
            cw.apply_verification(root, 'bisotun', 99, 'https://x.org/a', '2026-01-01', 'confirmed', None)
        with self.assertRaises(SystemExit):
            cw.apply_verification(root, 'nowhere', 1, 'https://x.org/a', '2026-01-01', 'confirmed', None)

    def test_crlf_files_keep_their_line_endings(self):
        root = make_root(newline='\r\n')
        cw.apply_verification(root, 'bisotun', 1, 'https://whc.unesco.org/en/list/1222/', '2026-01-01', 'confirmed', None)
        raw = (root / 'content' / 'heritage' / 'bisotun' / 'facts.md').read_bytes()
        self.assertIn(b'\r\n', raw)
        self.assertEqual(raw.count(b'\n'), raw.count(b'\r\n'))  # no bare LF introduced


class BatchTests(unittest.TestCase):
    def _csv(self, root: Path, body: str) -> Path:
        path = root / 'rows.csv'
        path.write_text('slug,n,source_url,accessed,confidence,note\n' + body, encoding='utf-8')
        return path

    def test_batch_is_fail_closed(self):
        root = make_root()
        before = facts(root)
        csv_path = self._csv(root, 'bisotun,1,https://whc.unesco.org/en/list/1222/,2026-01-01,confirmed,\n'
                                  'bisotun,2,ftp://bad/x,2026-01-01,confirmed,\n')
        code = cw.main(['verify', '--from-csv', str(csv_path), '--root', str(root)])
        self.assertEqual(code, 1)
        self.assertEqual(facts(root), before)  # nothing written when any row is invalid
        self.assertFalse((root / 'docs' / 'content-work' / 'audit.jsonl').exists())

    def test_batch_applies_every_valid_row(self):
        root = make_root()
        csv_path = self._csv(root, 'bisotun,1,https://whc.unesco.org/en/list/1222/,2026-01-01,confirmed,\n'
                                  'bisotun,2,https://www.britannica.com/place/Bisotun,2026-02-02,probable,ok\n')
        code = cw.main(['verify', '--from-csv', str(csv_path), '--root', str(root)])
        self.assertEqual(code, 0)
        after = facts(root)
        self.assertIn('https://www.britannica.com/place/Bisotun (accessed 2026-02-02)', after)
        audit = (root / 'docs' / 'content-work' / 'audit.jsonl').read_text(encoding='utf-8').splitlines()
        self.assertEqual(len(audit), 2)


class CliTests(unittest.TestCase):
    def run_cli(self, argv: list[str]) -> tuple[int, str, str]:
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = cw.main(argv)
        return code, out.getvalue(), err.getvalue()

    def test_list_ranks_and_reports_open_claims(self):
        root = make_root()
        code, out, _ = self.run_cli(['list', '--root', str(root), '--json'])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data[0]['slug'], 'bisotun')
        self.assertEqual(data[0]['open'], 2)
        self.assertEqual(data[0]['high'], 1)

    def test_show_prints_one_claim(self):
        root = make_root()
        code, out, _ = self.run_cli(['show', 'bisotun', '1', '--root', str(root)])
        self.assertEqual(code, 0)
        self.assertIn('claim #1', out)
        self.assertIn('یک ادعای باز', out)

    def test_verify_rejects_a_placeholder_source_before_touching_the_file(self):
        root = make_root()
        before = facts(root)
        code, _, err = self.run_cli(['verify', 'bisotun', '1', '--source-url', 'https://example.org/x',
                                     '--accessed', '2026-01-01', '--confidence', 'confirmed', '--root', str(root)])
        self.assertEqual(code, 1)
        self.assertIn('placeholder', err)
        self.assertEqual(facts(root), before)

    def test_verify_then_list_shows_the_claim_resolved(self):
        root = make_root()
        code, _, _ = self.run_cli(['verify', 'bisotun', '1', '--source-url', 'https://whc.unesco.org/en/list/1222/',
                                   '--accessed', '2026-01-01', '--confidence', 'confirmed', '--root', str(root)])
        self.assertEqual(code, 0)
        code, out, _ = self.run_cli(['list', '--root', str(root), '--json'])
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(out)[0]['open'], 1)

    def test_unknown_command_exits_two(self):
        code, _, err = self.run_cli(['frobnicate'])
        self.assertEqual(code, 2)
        self.assertIn('unknown command', err)


class RealRepositoryTests(unittest.TestCase):
    def test_open_claim_count_agrees_with_content_queue(self):
        queue = load_module(HERE / 'content-queue.py', 'content_queue')
        mine = {r['slug']: len(r['open']) for r in cw.work_rows(ROOT)}
        self.assertTrue(mine, 'no works with facts.md found under content/heritage')
        for slug, count in mine.items():
            self.assertEqual(count, queue.status(slug)['unresolved'],
                             f'{slug}: claims-workbench and content-queue disagree on open claims')


if __name__ == '__main__':
    unittest.main(verbosity=2)
