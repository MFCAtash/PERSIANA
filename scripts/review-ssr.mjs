#!/usr/bin/env node
// npm run review:ssr — offline visual review (see tools/ssr-render/README.md). Works without `next build` and without the network.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] ?? join(root, 'docs/phase-5/ssr-review-run'));
const site = join(out, '_site');
const sh = (cmd, env = {}) => spawnSync(cmd, { cwd: root, shell: true, stdio: 'inherit', env: { ...process.env, ...env } }).status === 0;
if (!existsSync(join(root, 'apps/web/public/media'))) { console.log('→ syncing assets (fonts, images, ornaments)'); if (!sh('node apps/web/scripts/sync-assets.mjs')) process.exit(1); }
console.log('→ rendering pages');
if (!sh(`node --import tsx --import ./tools/ssr-render/css-register.mjs tools/ssr-render/render.tsx "${site}"`, { TSX_TSCONFIG_PATH: 'tools/ssr-render/tsconfig.json' })) { console.error('render failed (is `marked` installed? npm i --no-save marked)'); process.exit(1); }
console.log('→ screenshots + measurements');
const ok = sh(`python3 tools/ssr-render/shoot.py "${site}" apps/web/public "${out}"`);
console.log(ok ? `\nDone → ${out}  (see PROBLEMS.md)` : '\nshoot failed (python3 -m pip install playwright && python3 -m playwright install chromium)');
process.exit(ok ? 0 : 1);
