/**
 * Release-gate rules, pure and filesystem-free (the CLI in scripts/release-check.ts does the I/O).
 *
 * Two modes, one implementation:
 *   release (default) — every work must be published+verified, have `fa.mdx`, sit on verified
 *                       coordinates and show no approved image without a verified licence. This is
 *                       what `deploy-production` runs.
 *   mvp               — only *published* works are considered, and at least `MVP_REQUIRED` of them
 *                       must be READY (published+verified, `fa.mdx`, licensed images). This is the
 *                       phase-5 exit criterion used by `content-queue.py --mvp`. Coordinates are a
 *                       release criterion, not an MVP one: the map already labels approximate
 *                       positions as approximate, so `_geo.yaml verified: false` cannot block the MVP.
 *
 * READY is deliberately the same four rules as scripts/content-queue.py. A received `fa.draft.md`
 * is NOT a releasable body: only `fa.mdx` (body format "mdx") counts, exactly like content-queue.
 * Claims are checked by `content-queue.py` (promotion refuses unresolved claims); this gate checks
 * the shape of the loaded content, and deploy-production runs both.
 */
import type { Work } from './types';

export type GateMode = 'mvp' | 'release';

/** Phase-5 exit criterion: at least three published works READY. */
export const MVP_REQUIRED = 3;

export interface GateOptions {
  mode: GateMode;
  /** MVP only; defaults to MVP_REQUIRED. */
  required?: number;
}

export type GateFindingCode =
  | 'not-published'
  | 'not-verified'
  | 'no-fa-mdx'
  | 'coordinates'
  | 'unlicensed'
  | 'not-enough'
  | 'no-works';

export interface GateFinding {
  /** Work slug, or "*" for a gate-level finding. */
  slug: string;
  code: GateFindingCode;
  message: string;
}

export interface GateResult {
  mode: GateMode;
  /** MVP: the required number of ready published works. Release: null. */
  required: number | null;
  published: string[];
  considered: string[];
  ready: string[];
  /** Findings that fail the gate. */
  blocking: GateFinding[];
  /** MVP only: published works that are not ready and therefore not counted. */
  warnings: GateFinding[];
  pass: boolean;
  summary: string;
}

/** The four READY rules, restricted to the active mode. */
export function workFindings(work: Work, mode: GateMode): GateFinding[] {
  const findings: GateFinding[] = [];

  if (mode === 'release' && (work.meta.status !== 'published' || !work.meta.verified)) {
    findings.push({
      slug: work.slug,
      code: 'not-published',
      message: `status=${work.meta.status}, verified=${work.meta.verified}`,
    });
  }
  if (mode === 'mvp' && !work.meta.verified) {
    findings.push({ slug: work.slug, code: 'not-verified', message: 'status=published but verified=false' });
  }
  if (work.bodies.fa?.format !== 'mdx') {
    findings.push({
      slug: work.slug,
      code: 'no-fa-mdx',
      message: 'no fa.mdx (a received fa.draft.md is not a releasable body)',
    });
  }
  if (mode === 'release' && !work.coordinatesVerified) {
    findings.push({
      slug: work.slug,
      code: 'coordinates',
      message: 'coordinates are approximate (_geo.yaml verified=false)',
    });
  }
  const unlicensed = work.media.images.filter((i) => i.status === 'approved' && !i.license_verified);
  if (unlicensed.length > 0) {
    findings.push({
      slug: work.slug,
      code: 'unlicensed',
      message: `${unlicensed.length} approved image(s) without a verified licence`,
    });
  }
  return findings;
}

/**
 * Applies the gate to already-loaded works.
 *
 * Release: any finding on any work blocks.
 * MVP: only published works are considered; non-ready published works are warnings (they are simply
 * not counted), and the gate blocks only when fewer than `required` are ready.
 */
export function evaluateGate(works: Work[], options: GateOptions): GateResult {
  const mode = options.mode;
  const required = mode === 'mvp' ? (options.required ?? MVP_REQUIRED) : null;
  const published = works.filter((w) => w.meta.status === 'published').map((w) => w.slug);
  const consideredWorks = mode === 'mvp' ? works.filter((w) => w.meta.status === 'published') : works;
  const ready: string[] = [];
  const blocking: GateFinding[] = [];
  const warnings: GateFinding[] = [];

  if (consideredWorks.length === 0) {
    blocking.push({
      slug: '*',
      code: 'no-works',
      message: mode === 'mvp' ? 'no published works found' : 'no works found',
    });
  }

  for (const work of consideredWorks) {
    const findings = workFindings(work, mode);
    if (findings.length === 0) {
      ready.push(work.slug);
    } else if (mode === 'mvp') {
      warnings.push(...findings);
    } else {
      blocking.push(...findings);
    }
  }

  if (mode === 'mvp' && required !== null && consideredWorks.length > 0 && ready.length < required) {
    blocking.push({
      slug: '*',
      code: 'not-enough',
      message: `${ready.length} published work(s) READY, ${required} required (phase-5 MVP exit criterion)`,
    });
  }

  const pass = blocking.length === 0;
  const summary =
    mode === 'mvp'
      ? `${pass ? 'MVP GATE PASS' : 'MVP GATE FAIL'} — ${ready.length}/${required} published works READY (${published.length} published of ${works.length})`
      : `${pass ? 'RELEASE GATE PASS' : `RELEASE GATE FAIL (${blocking.length})`} — ${ready.length}/${works.length} works READY`;

  return { mode, required, published, considered: consideredWorks.map((w) => w.slug), ready, blocking, warnings, pass, summary };
}

export interface GateArgs {
  mode: GateMode;
  json: boolean;
  help: boolean;
}

export const GATE_USAGE = `PERSIANA release gate

  tsx scripts/release-check.ts --gate=mvp       >= 3 published works READY (phase-5 exit criterion)
  tsx scripts/release-check.ts --gate=release   every work READY + verified coordinates (deploy gate, default)
  tsx scripts/release-check.ts --json           machine-readable result
  tsx scripts/release-check.ts --help

Exit codes: 0 gate passed · 1 gate failed · 2 bad arguments or a content load error.`;

/** Parses `--gate=mvp|release`, `--gate mvp|release`, `--json`, `--help`. Throws on anything else. */
export function parseGateArgs(argv: string[]): GateArgs {
  let mode: GateMode = 'release';
  let json = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === undefined) continue;
    if (arg === '-h' || arg === '--help') {
      help = true;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--gate' || arg.startsWith('--gate=')) {
      const value = arg === '--gate' ? argv[i + 1] : arg.slice('--gate='.length);
      if (value !== 'mvp' && value !== 'release') {
        throw new Error(`unknown gate "${value ?? ''}" (expected "mvp" or "release")`);
      }
      mode = value;
      if (arg === '--gate') i += 1;
      continue;
    }
    throw new Error(`unknown argument "${arg}"`);
  }

  return { mode, json, help };
}