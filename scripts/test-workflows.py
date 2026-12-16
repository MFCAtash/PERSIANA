#!/usr/bin/env python3
"""Static checks for the GitHub Actions workflows (stdlib unittest + PyYAML; no network, no runner).

    python3 scripts/test-workflows.py

Every workflow in this repository is written but, without a git remote and deployment credentials, GitHub
has never executed them. This test is the only thing that catches a typo (bad YAML, an unpinned action, a
malformed cron, a missing `production` environment) *before* the first real run. It is deliberately strict
about the release path: a broken deploy workflow is worse than no workflow.
"""
from __future__ import annotations

import re
import sys
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = ROOT / '.github' / 'workflows'
CRON = re.compile(r'^\S+\s+\S+\s+\S+\s+\S+\s+\S+$')
USES = re.compile(r'^[\w.-]+/[\w.-]+(/[\w.-]+)*@\S+$')


def workflow_files() -> list[Path]:
    return sorted(WORKFLOWS.glob('*.yml')) + sorted(WORKFLOWS.glob('*.yaml'))


def load(path: Path) -> dict:
    data = yaml.safe_load(path.read_text(encoding='utf8'))
    assert isinstance(data, dict), f'{path.name}: top level must be a mapping'
    return data


def jobs_of(doc: dict) -> dict:
    jobs = doc.get('jobs')
    assert isinstance(jobs, dict) and jobs, 'a workflow needs at least one job'
    return jobs


def trigger(doc: dict):
    """`on` is the YAML 1.1 boolean True once PyYAML resolves the key, so accept both spellings."""
    if 'on' in doc:
        return doc['on']
    return doc.get(True)


def walk(node, visit):
    if isinstance(node, dict):
        for key, value in node.items():
            visit(key, value)
            walk(value, visit)
    elif isinstance(node, list):
        for item in node:
            walk(item, visit)


class WorkflowTests(unittest.TestCase):
    def test_every_workflow_parses_and_has_a_trigger_and_jobs(self):
        files = workflow_files()
        self.assertGreaterEqual(len(files), 10, 'expected every workflow file to be present')
        for path in files:
            with self.subTest(workflow=path.name):
                doc = load(path)
                self.assertTrue(doc.get('name'), 'a workflow needs a name')
                self.assertIsNotNone(trigger(doc), 'a workflow needs a trigger (`on`)')
                for name, job in jobs_of(doc).items():
                    self.assertTrue(job.get('runs-on') or job.get('uses'), f'{path.name}:{name} has no runs-on/uses')
                    self.assertTrue(job.get('steps') or job.get('uses'), f'{path.name}:{name} has no steps')

    def test_every_action_is_pinned_to_a_ref(self):
        for path in workflow_files():
            doc = load(path)
            for name, job in jobs_of(doc).items():
                steps = job.get('steps') or ([job] if job.get('uses') else [])
                for step in steps:
                    uses = step.get('uses') if isinstance(step, dict) else None
                    if not uses:
                        continue
                    with self.subTest(workflow=path.name, job=name, uses=uses):
                        self.assertRegex(uses, USES, 'an action must be `owner/repo@ref` (never a floating branch)')
                        self.assertNotRegex(uses, r'@(master|main|HEAD)\b', 'pin the version, not a moving branch')

    def test_every_cron_has_five_fields(self):
        for path in workflow_files():
            doc = load(path)
            on = trigger(doc)
            schedules = on.get('schedule') if isinstance(on, dict) else None
            for entry in schedules or []:
                with self.subTest(workflow=path.name):
                    self.assertIsInstance(entry, dict)
                    self.assertRegex(entry.get('cron', ''), CRON)

    def test_secrets_are_never_used_in_a_trigger(self):
        for path in workflow_files():
            doc = load(path)
            trigger_dump = yaml.safe_dump(trigger(doc), allow_unicode=True)
            self.assertNotIn('secrets.', trigger_dump, f'{path.name}: secrets cannot be read in `on:`')

    def test_production_deploy_uses_the_protected_environment_and_runs_the_gates(self):
        doc = load(WORKFLOWS / 'deploy-production.yml')
        jobs = jobs_of(doc)
        envs = {job.get('environment') for job in jobs.values()}
        self.assertIn('production', envs, 'the production deploy must use the `production` environment (reviewer gate)')
        gates = yaml.safe_dump(jobs)
        self.assertIn('content-queue.py', gates)
        self.assertIn('content:release', gates)
        self.assertIn('deploy-assets.mjs', gates)
        self.assertIn('NEXT_PUBLIC_ALLOW_INDEXING', gates)

    def test_production_content_gate_mode_is_switchable_and_defaults_to_release(self):
        text = (WORKFLOWS / 'deploy-production.yml').read_text(encoding='utf8')
        self.assertIn('CONTENT_GATE', text)
        self.assertIn('${GATE:-release}', text, 'an unset CONTENT_GATE must default to the release gate')
        self.assertIn('content:release:mvp', text)
        self.assertIn('content:release ', text + ' ', 'the release branch must still run the strict gate')

    def test_staging_and_preview_keep_indexing_off(self):
        for name in ('deploy-staging.yml', 'deploy-preview.yml'):
            text = (WORKFLOWS / name).read_text(encoding='utf8')
            self.assertIn("NEXT_PUBLIC_ALLOW_INDEXING: 'false'", text, f'{name}: preview/staging must stay noindex')
            self.assertIn('--noindex', text, f'{name}: deploy assets must be written with noindex')

    def test_uptime_wires_an_optional_alert_webhook(self):
        text = (WORKFLOWS / 'uptime.yml').read_text(encoding='utf8')
        self.assertIn('ALERT_WEBHOOK_URL', text)
        self.assertIn('if: failure()', text)

    def test_container_scan_builds_with_the_db_extras_and_publishes_sarif(self):
        doc = load(WORKFLOWS / 'container-scan.yml')
        text = yaml.safe_dump(doc)
        self.assertIn('PERSIANA_INSTALL_DB=1', text)
        self.assertIn('trivy-action', text)
        self.assertIn('upload-sarif', text)
        self.assertIn('security-events: write', text)

    def test_no_workflow_is_left_as_a_draft_placeholder(self):
        for path in workflow_files():
            text = path.read_text(encoding='utf8')
            self.assertNotIn('TODO', text, f'{path.name}: remove TODO placeholders before the first run')


if __name__ == '__main__':
    unittest.main(verbosity=2)
