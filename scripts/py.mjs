#!/usr/bin/env node
// Cross-platform Python launcher for npm scripts: node scripts/py.mjs <script.py|...>
// Honours PERSIANA_PYTHON, then tries the usual interpreters in platform order.
import { spawnSync } from 'node:child_process';

const candidates = process.env.PERSIANA_PYTHON
  ? [[process.env.PERSIANA_PYTHON, []]]
  : process.platform === 'win32'
    ? [['python', []], ['py', ['-3']], ['python3', []]]
    : [['python3', []], ['python', []]];
const args = process.argv.slice(2);

for (const [cmd, prefix] of candidates) {
  const probe = spawnSync(cmd, [...prefix, '--version'], { encoding: 'utf8' });
  if (probe.status !== 0) continue;
  const run = spawnSync(cmd, [...prefix, ...args], { stdio: 'inherit' });
  process.exit(run.status ?? 1);
}

console.error('Python 3 not found. Install Python 3.12+ or set PERSIANA_PYTHON to the interpreter path.');
process.exit(1);
