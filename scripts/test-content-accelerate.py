#!/usr/bin/env python3
"""Tests for scripts/content-accelerate.py (stdlib unittest + PyYAML + rich, no database, no network).

    python3 scripts/test-content-accelerate.py

Builds a synthetic content tree so the cost model, the cheapest-first MVP pick, the batch files and the
consistency flags are proven without touching the repository, then asserts that the READY rule still agrees
with scripts/content-queue.py on the REAL repository (so the accelerator can never drift from the gate).
"""
from __future__ import annotations

import csv
import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
REG_COLUMNS = ['work_slug', 'file_name', 'role', 'width', 'height', 'status', 'auto_issues', 'suggested_action',
               'source_url', 'author', 'license', 'license_version', 'attribution_text', 'license_verified',
               'alt_fa', 'alt_en', 'your_notes']


def load_module(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


acc = load_module(HERE / 'content-accelerate.py', 'content_accelerate')
queue = load_module(HERE / 'content-queue.py', 'content_queue')


def write_work(root: Path, slug: str, *, open_claims: int, licensed: bool, fa: bool, published: bool, images: int) -> None:
    d = root / 'content' / 'heritage' / slug
    d.mkdir(parents=True)
    (d / 'meta.yaml').write_text(
        yaml.safe_dump({'slug': slug, 'name_fa': f'اثر {slug}', 'status': 'published' if published else 'draft', 'verified': published}, allow_unicode=True),
        encoding='utf8',
    )
    media = {'images': [{'file_name': f'{slug}-{i}.jpg', 'status': 'approved', 'license_verified': licensed, 'width': 1200, 'height': 800} for i in range(images)]}
    (d / 'media.yaml').write_text(yaml.safe_dump(media), encoding='utf8')
    rows = ['| # | claim | section | source | confidence | priority |', '|---|---|---|---|---|---|']
    for i in range(max(open_claims, 1)):
        if i < open_claims:
            rows.append(f'| {i + 1} | ادعای {i + 1} | ۱ | TODO | unverified | H |')
        else:
            rows.append(f'| {i + 1} | ادعای بسته | ۱ | a real page | confirmed | L |')
    (d / 'facts.md').write_text('\n'.join(rows) + '\n', encoding='utf8')
    if fa:
        (d / 'fa.mdx').write_text('---\nslug: x\n---\nbody\n', encoding='utf8')


def make_root() -> Path:
    root = Path(tempfile.mkdtemp(prefix='persiana-accelerate-'))
    heritage = root / 'content' / 'heritage'
    heritage.mkdir(parents=True)
    # cost = openClaims*3 + unlicensed*1 + (fa?0:2) + (published?0:1)
    write_work(root, 'ready', open_claims=0, licensed=True, fa=True, published=True, images=2)   # cost 0, READY
    write_work(root, 'lic1', open_claims=0, licensed=False, fa=True, published=True, images=1)   # cost 1
    write_work(root, 'mid', open_claims=0, licensed=False, fa=True, published=True, images=2)    # cost 2
    write_work(root, 'clm1', open_claims=1, licensed=True, fa=True, published=True, images=1)    # cost 3
    write_work(root, 'big', open_claims=3, licensed=False, fa=False, published=False, images=2)  # cost 14
    works = [{'slug': s, 'order': i + 1, 'name_fa': f'اثر {s}'} for i, s in enumerate(['ready', 'lic1', 'mid', 'clm1', 'big'])]
    (heritage / '_pilot.yaml').write_text(yaml.safe_dump({'works': works}, allow_unicode=True), encoding='utf8')
    (heritage / '_geo.yaml').write_text(yaml.safe_dump({'verified': False, 'works': {}}), encoding='utf8')

    reg = root / 'docs' / 'phase-0' / 'image-license-register.csv'
    reg.parent.mkdir(parents=True, exist_ok=True)
    with reg.open('w', encoding='utf-8-sig', newline='') as fh:
        writer = csv.DictWriter(fh, fieldnames=REG_COLUMNS)
        writer.writeheader()
        for work in works:
            slug = work['slug']
            for i in range(4):
                row = {c: '' for c in REG_COLUMNS}
                row.update({'work_slug': slug, 'file_name': f'{slug}-{i}.jpg', 'role': 'detail', 'width': '1200', 'height': '800', 'status': 'approved'})
                if slug == 'ready':
                    # a fully consistent work: every shown image is licensed and verified
                    row.update({'source_url': 'https://example.net/a', 'author': 'A', 'license': 'CC BY', 'license_verified': 'yes'})
                if i == 0 and slug == 'mid':
                    # filled but not yet verified -> the review tool should flag 'ready-to-verify'
                    row.update({'source_url': 'https://example.net/m', 'author': 'M', 'license': 'CC BY-SA'})
                if i == 1 and slug == 'clm1':
                    # a deliberately inconsistent row: verified but no licence
                    row.update({'license_verified': 'yes'})
                writer.writerow(row)
    return root


class AccelerateTests(unittest.TestCase):
    def setUp(self) -> None:
        self.root = make_root()
        # a previous test may have pointed content-queue at a synthetic tree; always reset to the real repo
        queue.HER = ROOT / 'content' / 'heritage'

    def test_ready_rule_agrees_with_content_queue_on_the_synthetic_tree(self):
        report = acc.collect(self.root)
        queue.HER = self.root / 'content' / 'heritage'
        for work in report['works']:
            mine = work['ready']
            theirs = queue.status(work['slug'])['ready']
            self.assertEqual(mine, theirs, f"{work['slug']}: accelerator and content-queue disagree")

    def test_costs_and_cheapest_mvp_pick(self):
        report = acc.collect(self.root)
        by_slug = {w['slug']: w for w in report['works']}
        self.assertEqual(by_slug['ready']['cost'], 0)
        self.assertEqual(by_slug['lic1']['cost'], 1)
        self.assertEqual(by_slug['mid']['cost'], 2)
        self.assertEqual(by_slug['clm1']['cost'], 3)
        self.assertEqual(by_slug['big']['cost'], 14)
        # ready=1, so two more works are needed for the MVP gate; the two cheapest are chosen
        self.assertEqual(report['mvp']['readyNow'], 1)
        self.assertEqual(report['mvp']['missing'], 2)
        self.assertEqual(report['mvp']['cheapest'], ['lic1', 'mid'])
        self.assertEqual(report['totals']['mvpCost'], 3)
        # sorted cheapest first
        self.assertEqual([w['slug'] for w in report['works']], ['ready', 'lic1', 'mid', 'clm1', 'big'])

    def test_simulate_markdown_names_the_path_and_the_gate(self):
        text = acc.simulate_markdown(acc.collect(self.root))
        self.assertIn('READY-SIM', text)
        self.assertIn('lic1', text)
        self.assertIn('MVP', text)

    def test_batch_writes_index_work_files_and_a_filtered_todo_csv(self):
        report = acc.collect(self.root)
        files = acc.write_batch(self.root, report)
        self.assertEqual(len(files), len(report['works']) + 2)  # per work + INDEX + csv
        index = self.root / 'docs' / 'content-work' / 'batch' / 'INDEX.md'
        self.assertTrue(index.exists())
        self.assertTrue((self.root / 'docs' / 'content-work' / 'batch' / 'big.md').exists())
        with (self.root / 'docs' / 'phase-0' / 'licence-todo.csv').open(encoding='utf-8-sig', newline='') as fh:
            rows = list(csv.DictReader(fh))
        # 'ready'-0 is verified; everything else is not -> the verified row must be absent
        self.assertNotIn('ready-0.jpg', [r['file_name'] for r in rows])
        self.assertIn('big-0.jpg', [r['file_name'] for r in rows])
        self.assertEqual(rows[0]['priority'], '2')  # lic1 is the cheapest non-ready work (ready is #1)

    def test_review_finds_the_planted_inconsistencies(self):
        flags = acc.review_flags(self.root, acc.collect(self.root))
        kinds = {(f['slug'], f['flag']) for f in flags}
        self.assertIn(('clm1', 'verified-without-licence'), kinds)
        self.assertTrue(any(f['flag'] == 'ready-to-verify' for f in flags))
        text = acc.review_markdown(flags)
        self.assertIn('REVIEW-FLAGS', text)

    def test_review_flags_confidence_without_source(self):
        d = self.root / 'content' / 'heritage' / 'big'
        rows = d.joinpath('facts.md').read_text(encoding='utf8').splitlines()
        rows[2] = '| 1 | ادعا | ۱ | TODO | confirmed | H |'
        d.joinpath('facts.md').write_text('\n'.join(rows) + '\n', encoding='utf8')
        flags = acc.review_flags(self.root, acc.collect(self.root))
        self.assertIn(('big', 'confidence-without-source'), {(f['slug'], f['flag']) for f in flags})

    def test_ready_flag_agrees_with_content_queue_on_the_real_repository(self):
        heritage = ROOT / 'content' / 'heritage'
        pilot = yaml.safe_load((heritage / '_pilot.yaml').read_text(encoding='utf8'))['works']
        report = acc.collect(ROOT)
        mine = {w['slug']: w['ready'] for w in report['works']}
        for work in pilot:
            slug = work['slug']
            self.assertEqual(mine[slug], queue.status(slug)['ready'], f'{slug}: accelerator and content-queue disagree')


if __name__ == '__main__':
    sys.exit(unittest.main(verbosity=2))