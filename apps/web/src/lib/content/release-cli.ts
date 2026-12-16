/**
 * CLI body for the release gate, separated from the executable so it can be tested end-to-end without
 * spawning a process or touching the repository. `scripts/release-check.ts` is a four-line wrapper.
 */
import type { ContentIssue, Work } from './types';
import { GATE_USAGE, evaluateGate, parseGateArgs } from './release-gate';

export interface ReleaseCheckInput {
  works: Work[];
  issues: ContentIssue[];
}

export interface ReleaseCheckIO {
  log: (message: string) => void;
  error: (message: string) => void;
}

const CONSOLE_IO: ReleaseCheckIO = {
  log: (message) => console.log(message),
  error: (message) => console.error(message),
};

/**
 * Runs the gate and returns the process exit code: 0 pass, 1 gate fail, 2 bad arguments or content errors.
 * Pure with respect to the filesystem: the caller supplies the loaded works and issues.
 */
export function runReleaseCheck(argv: string[], input: () => ReleaseCheckInput, io: ReleaseCheckIO = CONSOLE_IO): number {
  let args;
  try {
    args = parseGateArgs(argv);
  } catch (error) {
    io.error(`release-check: ${(error as Error).message}\n\n${GATE_USAGE}`);
    return 2;
  }
  if (args.help) {
    io.log(GATE_USAGE);
    return 0;
  }

  const { works, issues } = input();
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    for (const issue of errors) io.error(`  ✘ ${issue.file}: ${issue.path ? `${issue.path}: ` : ''}${issue.message}`);
    io.error(`RELEASE CHECK FAIL — ${errors.length} content error(s) must be fixed before any gate can run`);
    return 2;
  }

  const result = evaluateGate(works, { mode: args.mode });
  if (args.json) {
    io.log(JSON.stringify(result, null, 2));
    return result.pass ? 0 : 1;
  }

  io.log(
    `PERSIANA release gate — mode=${result.mode}${result.required === null ? '' : ` (requires ${result.required} published works)`}`,
  );
  io.log('');
  for (const finding of result.blocking) io.error(`  ✘ ${finding.slug}: ${finding.message}`);
  for (const finding of result.warnings) io.log(`  · not counted — ${finding.slug}: ${finding.message}`);
  if (result.blocking.length > 0 || result.warnings.length > 0) io.log('');
  io.log(result.summary);
  return result.pass ? 0 : 1;
}