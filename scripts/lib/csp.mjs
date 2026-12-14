// Pure helpers for the CSP step (phase 6 "report-only", release hardening "enforce", the default since the release-hardening step). No I/O here, so they are unit-tested (scripts/test-csp.mjs).
import { createHash } from 'node:crypto';

/** Inline <script> bodies (no src attribute) of an HTML string. JSON data blocks (type=application/ld+json) are not executed → ignored. */
export function inlineScripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/type\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs)) continue;
    if (m[2].trim() === '') continue;
    out.push(m[2]);
  }
  return out;
}
export const hashOf = (code) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;
export const inlineStyles = (html) => [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).filter((x) => x.trim() !== '');

/** Directive list. `scriptHashes` null → 'unsafe-inline' for scripts (documented fallback, ADR-0015). */
export function policy({ scriptHashes = null, styleHashes = [], mode = 'enforce' } = {}) {
  const script = scriptHashes ? ["'self'", ...scriptHashes].join(' ') : "'self' 'unsafe-inline'";
  const style = ["'self'", ...styleHashes].join(' ');
  const d = [
    "default-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    `script-src ${script}`,
    // Script *elements* keep 'unsafe-inline' until hashes are proven to fit (ADR-0015); inline
    // event-handler *attributes* are already forbidden: nothing in the tree emits on*= handlers.
    "script-src-attr 'none'",
    `style-src ${style}`,
    "style-src-attr 'unsafe-inline'", // React style={{…}} attributes; elements stay locked down
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'", // we embed nothing (videos are native <video>, self-hosted); no third-party frames
  ];
  return { header: mode === 'enforce' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', value: d.join('; ') };
}

/** Cloudflare Pages limits: 100 rules, 2000 characters per rule line. Returns problems (empty = fits). */
export function headersLimits(rules) {
  const problems = [];
  if (rules.length > 100) problems.push(`${rules.length} rules (limit 100)`);
  for (const r of rules) if (r.length > 2000) problems.push(`a rule line is ${r.length} chars (limit 2000)`);
  return problems;
}
