import { describe, expect, it, vi } from 'vitest';
import { runReleaseCheck } from '@/lib/content/release-cli';
import type { ContentIssue } from '@/lib/content/types';
import { image, work } from './factories';

const licensed = () => [image({ file_name: 'a.jpg', license_verified: true })];

function published(slug: string, overrides: Partial<Parameters<typeof work>[0]> = {}) {
  return work({
    slug,
    meta: { status: 'published', verified: true },
    fa: 'mdx',
    coordinatesVerified: true,
    images: licensed(),
    ...overrides,
  });
}

/** Captures what the CLI would print and returns the exit code. */
function run(argv: string[], works: ReturnType<typeof work>[], issues: ContentIssue[] = []) {
  const out: string[] = [];
  const err: string[] = [];
  const code = runReleaseCheck(
    argv,
    () => ({ works, issues }),
    { log: (m) => out.push(m), error: (m) => err.push(m) },
  );
  return { code, out: out.join('\n'), err: err.join('\n') };
}

describe('release-check CLI — mvp mode', () => {
  it('exits 0 with three published works and never counts drafts', () => {
    const { code, out } = run(['--gate=mvp'], [published('a'), published('b'), published('c'), work({ slug: 'd', fa: 'md' })]);
    expect(code).toBe(0);
    expect(out).toContain('mode=mvp');
    expect(out).toContain('3/3');
    expect(out).toContain('MVP GATE PASS');
  });

  it('exits 1 below three and lists the shortfall', () => {
    const { code, out, err } = run(['--gate=mvp'], [published('a'), published('b')]);
    expect(code).toBe(1);
    expect(err).toContain('3 required');
    expect(out).toContain('MVP GATE FAIL');
  });

  it('prints not-counted warnings for a published work that is not ready', () => {
    const unlicensed = [image({ file_name: 'x.jpg' })];
    const { code, out } = run(['--gate=mvp'], [published('a', { images: unlicensed }), published('b'), published('c')]);
    expect(code).toBe(1); // b and c ready, a is not: 2 < 3
    expect(out).toContain('· not counted — a:');
  });

  it('emits machine-readable JSON with --json', () => {
    const { code, out } = run(['--gate=mvp', '--json'], ['a', 'b', 'c'].map((s) => published(s)));
    expect(code).toBe(0);
    const result = JSON.parse(out);
    expect(result.mode).toBe('mvp');
    expect(result.pass).toBe(true);
    expect(result.ready).toEqual(['a', 'b', 'c']);
  });

  it('exits 1 in JSON mode when the gate fails', () => {
    const { code, out } = run(['--gate=mvp', '--json'], [published('a')]);
    expect(code).toBe(1);
    expect(JSON.parse(out).pass).toBe(false);
  });
});

describe('release-check CLI — release mode', () => {
  it('exits 0 only when every work is ready and coordinates are verified', () => {
    expect(run([], [published('a'), published('b')]).code).toBe(0);
    expect(run(['--gate=release'], [published('a', { coordinatesVerified: false })]).code).toBe(1);
    expect(run(['--gate=release'], [work({ slug: 'draft', fa: 'md' })]).code).toBe(1);
  });

  it('prints each blocking finding on stderr', () => {
    const { code, err, out } = run([], [published('a', { images: [image({ file_name: 'x.jpg' })] })]);
    expect(code).toBe(1);
    expect(err).toContain('a: 1 approved image(s) without a verified licence');
    expect(out).toContain('RELEASE GATE FAIL');
  });
});

describe('release-check CLI — arguments and content errors', () => {
  it('prints usage and exits 0 for --help', () => {
    const { code, out } = run(['--help'], []);
    expect(code).toBe(0);
    expect(out).toContain('--gate=mvp');
    expect(out).toContain('--gate=release');
  });

  it('exits 2 for an unknown gate or argument, without loading content', () => {
    const { code, err } = run(['--gate=beta'], []);
    expect(code).toBe(2);
    expect(err).toContain('expected "mvp" or "release"');
    expect(run(['--nope'], []).code).toBe(2);
  });

  it('exits 2 and refuses any gate when the content does not load', () => {
    const issues: ContentIssue[] = [{ file: 'content/heritage/x/meta.yaml', path: 'status', message: 'bad', level: 'error' }];
    const { code, err } = run(['--gate=mvp'], [published('a'), published('b'), published('c')], issues);
    expect(code).toBe(2);
    expect(err).toContain('content error(s) must be fixed');
    expect(err).toContain('meta.yaml: status: bad');
  });

  it('prints an issue without a path cleanly', () => {
    const issues: ContentIssue[] = [{ file: 'content/heritage/x/media.yaml', path: '', message: 'broken', level: 'error' }];
    const { code, err } = run([], [published('a')], issues);
    expect(code).toBe(2);
    expect(err).toContain('media.yaml: broken');
    expect(err).not.toContain(': : ');
  });

  it('ignores warnings when the content loads', () => {
    const issues: ContentIssue[] = [{ file: 'x', path: '', message: 'meh', level: 'warning' }];
    expect(run(['--gate=mvp'], ['a', 'b', 'c'].map((s) => published(s)), issues).code).toBe(0);
  });

  it('writes to the console by default when no IO is injected', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(runReleaseCheck(['--help'], () => ({ works: [], issues: [] }))).toBe(0);
      expect(runReleaseCheck(['--nope'], () => ({ works: [], issues: [] }))).toBe(2);
      expect(log).toHaveBeenCalled();
      expect(error).toHaveBeenCalled();
    } finally {
      log.mockRestore();
      error.mockRestore();
    }
  });
});