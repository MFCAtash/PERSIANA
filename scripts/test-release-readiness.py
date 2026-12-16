#!/usr/bin/env python3
"""Tests for scripts/release-readiness.py (stdlib unittest + PyYAML; no database, no network).

    python3 scripts/test-release-readiness.py

Builds synthetic content trees in a temporary directory, so it proves the READY rules and both gates
without touching the repository. It also asserts that the READY flag agrees with
scripts/content-queue.py on the real repository (same four rules), so the two tools cannot drift.
"""
from __future__ import annotations

import importlib.util
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def load_module(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


readiness = load_module(HERE / 'release-readiness.py', 'release_readiness')
queue = load_module(HERE / 'content-queue.py', 'content_queue')


def write_work(root: Path, slug: str, *, open_claim: bool, fa: bool, published: bool, licensed: bool) -> None:
    d = root / 'content' / 'heritage' / slug
    d.mkdir(parents=True)
    (d / 'meta.yaml').write_text(
        yaml.safe_dump({'slug': slug, 'name_fa': slug, 'status': 'published' if published else 'draft', 'verified': published}, allow_unicode=True),
        encoding='utf8',
    )
    (d / 'media.yaml').write_text(
        yaml.safe_dump({'images': [{'file_name': 'a.jpg', 'status': 'approved', 'license_verified': licensed, 'width': 1000, 'height': 800}]}),
        encoding='utf8',
    )
    source = 'TODO' if open_claim else 'A real page the owner opened'
    conf = 'unverified' if open_claim else 'confirmed'
    (d / 'facts.md').write_text(f'| # | claim | section | source | confidence |\n|---|---|---|---|---|\n| 1 | a claim | 1 | {source} | {conf} |\n', encoding='utf8')
    if fa:
        (d / 'fa.mdx').write_text('---\nslug: x\n---\nbody\n', encoding='utf8')


def make_root(*, geo_verified: bool, good: int, bad: int) -> Path:
    root = Path(tempfile.mkdtemp(prefix='persiana-readiness-'))
    heritage = root / 'content' / 'heritage'
    heritage.mkdir(parents=True)
    works = []
    for i in range(good):
        slug = f'good-{i + 1}'
        works.append({'order': i + 1, 'slug': slug, 'name_fa': slug})
        write_work(root, slug, open_claim=False, fa=True, published=True, licensed=True)
    for i in range(bad):
        slug = f'bad-{i + 1}'
        works.append({'order': good + i + 1, 'slug': slug, 'name_fa': slug})
        write_work(root, slug, open_claim=True, fa=False, published=False, licensed=False)
    (heritage / '_pilot.yaml').write_text(yaml.safe_dump({'works': works}, allow_unicode=True), encoding='utf8')
    (heritage / '_geo.yaml').write_text(yaml.safe_dump({'verified': geo_verified, 'works': {}}), encoding='utf8')
    return root


class ReadinessTests(unittest.TestCase):
    def test_ready_rules_match_the_content_queue(self):
        root = make_root(geo_verified=True, good=2, bad=1)
        report = readiness.collect(root)
        by_slug = {w['slug']: w for w in report['works']}
        self.assertTrue(by_slug['good-1']['ready'])
        self.assertEqual(by_slug['good-1']['blockers'], [])
        self.assertFalse(by_slug['bad-1']['ready'])
        self.assertEqual(len(by_slug['bad-1']['blockers']), 4)  # claims, fa.mdx, status, licence

    def test_mvp_and_deploy_gates_are_reported_separately(self):
        root = make_root(geo_verified=False, good=3, bad=1)
        report = readiness.collect(root)
        self.assertTrue(report['gate']['mvp']['pass'])
        self.assertFalse(report['gate']['release']['pass'])
        self.assertFalse(report['gate']['deploy'])
        reasons = ' '.join(report['gate']['release']['reasons'])
        self.assertIn('_geo.yaml', reasons)
        self.assertIn('not READY', reasons)

    def test_mvp_gate_counts_only_published_works(self):
        # 3 published+ready works and 4 drafts: MVP passes, release fails, the published count is explicit
        root = make_root(geo_verified=False, good=3, bad=4)
        report = readiness.collect(root)
        self.assertEqual(report['gate']['mvp']['published'], 3)
        self.assertEqual(report['gate']['mvp']['ready'], 3)
        self.assertTrue(report['gate']['mvp']['pass'])
        self.assertFalse(report['gate']['release']['pass'])

    def test_cli_gate_modes_choose_the_right_gate(self):
        three_published = make_root(geo_verified=False, good=3, bad=2)
        two_published = make_root(geo_verified=False, good=2, bad=0)
        quiet = io.StringIO()
        with redirect_stdout(quiet), redirect_stderr(quiet):
            self.assertEqual(readiness.main(['--root', str(three_published), '--gate=mvp', '--json']), 0)
            self.assertEqual(readiness.main(['--root', str(three_published), '--gate=release', '--json']), 1)
            self.assertEqual(readiness.main(['--root', str(three_published), '--gate', '--json']), 1)
            self.assertEqual(readiness.main(['--root', str(two_published), '--gate=mvp', '--json']), 1)

    def test_markdown_names_both_gate_modes(self):
        root = make_root(geo_verified=False, good=1, bad=1)
        text = readiness.markdown(readiness.collect(root))
        self.assertIn('--gate=mvp', text)
        self.assertIn('--gate=release', text)
        self.assertIn('CONTENT_GATE', text)

    def test_deploy_gate_passes_only_when_every_work_is_ready_and_geo_is_verified(self):
        root = make_root(geo_verified=True, good=3, bad=0)
        report = readiness.collect(root)
        self.assertTrue(report['gate']['mvp']['pass'])
        self.assertTrue(report['gate']['release']['pass'])
        self.assertTrue(report['gate']['deploy'])

    def test_markdown_lists_each_blocked_work_and_the_policy_decision(self):
        root = make_root(geo_verified=False, good=1, bad=1)
        report = readiness.collect(root)
        text = readiness.markdown(report)
        self.assertIn('آمادگی انتشار', text)
        self.assertIn('### bad-1', text)
        self.assertIn('release-check.ts', text)
        self.assertIn('MVP', text)

    def test_gate_exit_codes(self):
        failing = make_root(geo_verified=True, good=2, bad=0)
        passing = make_root(geo_verified=True, good=3, bad=0)
        self.assertEqual(readiness.main(['--root', str(failing), '--gate', '--json']), 1)
        self.assertEqual(readiness.main(['--root', str(passing), '--gate', '--json']), 0)

    def test_ready_flag_agrees_with_content_queue_on_the_real_repository(self):
        heritage = ROOT / 'content' / 'heritage'
        pilot = yaml.safe_load((heritage / '_pilot.yaml').read_text(encoding='utf8'))['works']
        for work in pilot:
            slug = work['slug']
            mine = readiness.work_status(ROOT, slug)['ready']
            theirs = queue.status(slug)['ready']
            self.assertEqual(mine, theirs, f'{slug}: release-readiness and content-queue disagree')


if __name__ == '__main__':
    unittest.main(verbosity=2)