// Single source of truth for the security headers of the static site (ADR-0017). Pure: no I/O, unit-tested (scripts/test-headers.mjs).
// deploy/cloudflare-pages/_headers and deploy/nginx/persiana.conf must carry exactly these values; `node scripts/headers-audit.mjs` enforces it.
import { policy } from './csp.mjs';

export const SECURITY_HEADERS = Object.freeze({
  // One year, subdomains included. No `preload`: that is an irreversible, domain-wide commitment the owner must choose (docs/phase-7/OWNER-DECISIONS.fa.md).
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-site',
  'X-Permitted-Cross-Domain-Policies': 'none',
});

/** Everything both host configs must send: the fixed headers plus the CSP line. Enforced from the release-hardening step; `mode: 'report-only'` still builds the observation variant. */
export function expectedHeaders({ mode = 'enforce' } = {}) {
  const csp = policy({ mode });
  return { ...SECURITY_HEADERS, [csp.header]: csp.value };
}

const CSP_NAMES = ['Content-Security-Policy', 'Content-Security-Policy-Report-Only'];

/** `_headers` text → Map(header → value) for the `/*` block (the block that sets headers for every path; a blank line ends it). */
export function parseHeadersFile(text) {
  const found = new Map();
  let inAll = false;
  for (const raw of text.split(/\r?\n/)) {
    if (raw.trim() === '') { inAll = false; continue; }
    if (/^\s*#/.test(raw)) continue;
    if (!/^\s/.test(raw)) { inAll = raw.trim() === '/*'; continue; }
    if (!inAll) continue;
    const m = raw.trim().match(/^([A-Za-z0-9-]+):\s*(.*)$/);
    if (m) found.set(m[1], m[2].trim());
  }
  return found;
}

/** nginx text → Map(header → value) from `add_header NAME "value" always;` lines (quotes optional). */
export function parseNginxHeaders(text) {
  const found = new Map();
  for (const m of text.matchAll(/^\s*add_header\s+([A-Za-z0-9-]+)\s+(?:"([^"]*)"|(\S+?))\s*(?:always)?\s*;/gm)) {
    if (m[1] === 'Cache-Control' || m[1] === 'Content-Type') continue;
    found.set(m[1], (m[2] ?? m[3]).trim());
  }
  return found;
}

/** Compare a parsed config with the expectation. Returns a list of problems (empty = OK). */
export function auditHeaders(found, label, { requireCsp = true, expected = expectedHeaders() } = {}) {
  const problems = [];
  const cspPresent = CSP_NAMES.filter((n) => found.has(n));
  for (const [name, value] of Object.entries(expected)) {
    const isCsp = CSP_NAMES.includes(name);
    if (isCsp) continue; // handled below: either header name is accepted, but the value must match
    if (!found.has(name)) problems.push(`${label}: missing ${name}`);
    else if (found.get(name) !== value) problems.push(`${label}: ${name} is "${found.get(name)}", expected "${value}"`);
  }
  const wanted = policy().value;
  if (cspPresent.length === 0 && requireCsp) problems.push(`${label}: no Content-Security-Policy(-Report-Only)`);
  if (cspPresent.length > 1) problems.push(`${label}: both CSP and CSP-Report-Only are set`);
  for (const n of cspPresent) {
    const v = found.get(n);
    if (v !== wanted && !/script-src 'self'(?: 'sha256-[^']+')+/.test(v)) problems.push(`${label}: ${n} differs from scripts/lib/csp.mjs policy()`);
    if (/unsafe-eval/.test(v)) problems.push(`${label}: CSP allows unsafe-eval`);
    if (/(?:^|[\s;])(?:\*|https?:|http:)(?=[\s;]|$)/.test(v)) problems.push(`${label}: CSP allows a wildcard or external scheme`);
  }
  const hsts = found.get('Strict-Transport-Security') ?? '';
  const age = Number(hsts.match(/max-age=(\d+)/)?.[1] ?? 0);
  if (hsts && age < 31536000) problems.push(`${label}: HSTS max-age ${age} is below one year`);
  if (/preload/i.test(hsts)) problems.push(`${label}: HSTS preload must be an explicit owner decision (ADR-0017), not a default`);
  return problems;
}

/**
 * nginx drops inherited add_header directives inside any location that sets its own add_header.
 * Returns problems for the server level (must include the snippet) and for each location that has add_header but no include.
 */
export function nginxInheritanceProblems(conf, label) {
  const problems = [];
  const INC = /include\s+[^;]*security-headers\.conf\s*;/;
  const stripped = conf.replace(/^\s*#.*$/gm, '');
  if (!INC.test(stripped.replace(/location\b[^{]*\{[^{}]*\}/g, ''))) problems.push(`${label}: the server block does not include the security-headers snippet`);
  for (const m of stripped.matchAll(/location\b([^{]*)\{([^{}]*)\}/g)) {
    if (/add_header/.test(m[2]) && !INC.test(m[2])) problems.push(`${label}: location${m[1].trimEnd()} sets add_header but does not include the security-headers snippet (nginx would drop the security headers there)`);
  }
  return problems;
}
