import { describe, expect, it } from 'vitest';
import { MVP_REQUIRED, evaluateGate, parseGateArgs } from '@/lib/content/release-gate';
import { image, work } from './factories';

const licensed = () => [image({ file_name: 'a.jpg', license_verified: true })];

/** A published, verified work whose fa body is a releasable fa.mdx. */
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

describe('release gate — release mode (the deploy gate)', () => {
  it('passes when every work is published, has fa.mdx, verified coordinates and licensed images', () => {
    const result = evaluateGate([published('a'), published('b')], { mode: 'release' });
    expect(result.pass).toBe(true);
    expect(result.blocking).toEqual([]);
    expect(result.ready).toEqual(['a', 'b']);
    expect(result.summary).toContain('RELEASE GATE PASS');
  });

  it('fails a draft work and a body that is only a received draft', () => {
    const result = evaluateGate([published('a'), work({ slug: 'draft', fa: 'md' })], { mode: 'release' });
    expect(result.pass).toBe(false);
    const codes = result.blocking.map((f) => f.code);
    expect(codes).toContain('not-published');
    expect(codes).toContain('no-fa-mdx');
  });

  it('fails release when coordinates are approximate', () => {
    const result = evaluateGate([published('a', { coordinatesVerified: false })], { mode: 'release' });
    expect(result.pass).toBe(false);
    expect(result.blocking.map((f) => f.code)).toContain('coordinates');
  });

  it('fails an approved image without a verified licence', () => {
    const images = [image({ file_name: 'a.jpg', license_verified: false })];
    const result = evaluateGate([published('a', { images })], { mode: 'release' });
    expect(result.pass).toBe(false);
    expect(result.blocking.map((f) => f.code)).toContain('unlicensed');
    expect(result.blocking[0]?.message).toContain('without a verified licence');
  });

  it('never passes an empty tree', () => {
    const result = evaluateGate([], { mode: 'release' });
    expect(result.pass).toBe(false);
    expect(result.blocking).toEqual([expect.objectContaining({ code: 'no-works' })]);
  });
});

describe('release gate — mvp mode (the phase-5 exit criterion)', () => {
  it('passes with three published works and ignores drafts entirely', () => {
    const works = [published('a'), published('b'), published('c'), work({ slug: 'draft', fa: 'md' })];
    const result = evaluateGate(works, { mode: 'mvp' });
    expect(result.pass).toBe(true);
    expect(result.ready).toEqual(['a', 'b', 'c']);
    expect(result.published).toEqual(['a', 'b', 'c']);
    expect(result.considered).toEqual(['a', 'b', 'c']);
    expect(result.warnings).toEqual([]);
    expect(result.summary).toContain('3/3');
  });

  it('fails below three and names the shortfall', () => {
    const result = evaluateGate([published('a'), published('b')], { mode: 'mvp' });
    expect(result.pass).toBe(false);
    expect(result.blocking).toEqual([expect.objectContaining({ code: 'not-enough' })]);
    expect(result.blocking[0]?.message).toContain(`${MVP_REQUIRED} required`);
  });

  it('does not require verified coordinates (that is a release criterion)', () => {
    const works = ['a', 'b', 'c'].map((slug) => published(slug, { coordinatesVerified: false }));
    const result = evaluateGate(works, { mode: 'mvp' });
    expect(result.pass).toBe(true);
    expect(result.blocking).toEqual([]);
  });

  it('does not count a published work whose only body is a received draft', () => {
    const result = evaluateGate([published('a'), published('b'), published('c', { fa: 'md' })], { mode: 'mvp' });
    expect(result.pass).toBe(false);
    expect(result.ready).toEqual(['a', 'b']);
    expect(result.warnings.map((f) => f.code)).toContain('no-fa-mdx');
  });

  it('does not count a published work that is not verified', () => {
    const unverified = published('c', { meta: { status: 'published', verified: false } });
    const result = evaluateGate([published('a'), published('b'), unverified], { mode: 'mvp' });
    expect(result.pass).toBe(false);
    expect(result.ready).toEqual(['a', 'b']);
    expect(result.warnings.map((f) => f.code)).toContain('not-verified');
  });

  it('honours a custom required count', () => {
    const result = evaluateGate([published('a')], { mode: 'mvp', required: 1 });
    expect(result.pass).toBe(true);
    expect(result.required).toBe(1);
  });

  it('never passes an empty tree', () => {
    const result = evaluateGate([], { mode: 'mvp' });
    expect(result.pass).toBe(false);
    expect(result.blocking).toEqual([expect.objectContaining({ code: 'no-works' })]);
  });
});

describe('parseGateArgs', () => {
  it('defaults to the release gate', () => {
    expect(parseGateArgs([])).toEqual({ mode: 'release', json: false, help: false });
  });

  it('reads both spellings of --gate', () => {
    expect(parseGateArgs(['--gate=mvp']).mode).toBe('mvp');
    expect(parseGateArgs(['--gate', 'mvp']).mode).toBe('mvp');
    expect(parseGateArgs(['--gate=release']).mode).toBe('release');
  });

  it('reads --json and --help', () => {
    expect(parseGateArgs(['--gate=mvp', '--json'])).toEqual({ mode: 'mvp', json: true, help: false });
    expect(parseGateArgs(['--help']).help).toBe(true);
  });

  it('rejects an unknown mode', () => {
    expect(() => parseGateArgs(['--gate=beta'])).toThrow(/expected "mvp" or "release"/);
    expect(() => parseGateArgs(['--gate'])).toThrow(/expected "mvp" or "release"/);
  });

  it('rejects an unknown argument', () => {
    expect(() => parseGateArgs(['--gates=mvp'])).toThrow(/unknown argument/);
  });

  it('skips an undefined slot defensively', () => {
    expect(parseGateArgs([undefined as unknown as string, '--gate=mvp']).mode).toBe('mvp');
  });
});