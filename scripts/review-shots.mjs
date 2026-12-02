#!/usr/bin/env node
// npm run review:shots  — needs a finished `npm run build` and Playwright's Chromium (`npx playwright install chromium`).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(join(root, 'apps/web/out/fa/index.html'))) { console.error('apps/web/out is missing: run `npm run build` first.'); process.exit(1); }
const r = spawnSync('npx playwright test e2e/review-shots.spec.ts --reporter=list', { cwd: join(root, 'apps/web'), shell: true, stdio: 'inherit', env: { ...process.env, REVIEW_SHOTS: '1' } });
console.log('\nDone → docs/phase-5/review-shots/ (see PROBLEMS.md and layout-report.json). Zip that folder and send it back.');
process.exit(r.status ?? 1);
