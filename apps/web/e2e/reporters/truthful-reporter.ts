import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/**
 * TruthfulReporter — gate on real `failed==0`, NOT `unexpected`. Logs every
 * onTestEnd + errors so hidden non-listed events are visible. Not modifying
 * tests. Does NOT call process.exit (lets Playwright finish); sets exitCode.
 */
export default class TruthfulReporter implements Reporter {
  private failed = 0;
  private passed = 0;
  private skipped = 0;
  private total = 0;
  private errorSummaries: string[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    this.total++;
    // eslint-disable-next-line no-console
    console.log(`[truthful] test=${JSON.stringify(test.title.slice(0, 48))} status=${result.status} errors=${result.errors?.length ?? 0}`);
    if (result.status === 'passed') this.passed++;
    else if (result.status === 'skipped') this.skipped++;
    else this.failed++; // failed | timedOut | interrupted
    for (const e of result.errors ?? []) this.errorSummaries.push(`${test.title}: ${String((e as { message?: string }).message ?? e).slice(0, 120)}`);
  }

  onEnd(result: FullResult): void {
    const ok = this.failed === 0; // gate on real failure, NOT `unexpected`
    // eslint-disable-next-line no-console
    console.log(
      `[truthful] total=${this.total} passed=${this.passed} failed=${this.failed} skipped=${this.skipped} pwStatus=${result.status} => exit ${ok ? 0 : 1}`,
    );
    if (this.errorSummaries.length) {
      // eslint-disable-next-line no-console
      console.log('[truthful] error samples:\n' + this.errorSummaries.slice(0, 5).join('\n'));
    }
    process.exitCode = ok ? 0 : 1;
  }
}
