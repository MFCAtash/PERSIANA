/**
 * Host-agnostic deploy assets for the exported static site (ADR-0009/0017).
 *
 * The three deploy jobs (preview / staging / production) must assemble `apps/web/out` identically;
 * this module is the single source of that step so they cannot drift:
 *   - `_redirects`  — the locale entry point (`/` → `/fa/`).
 *   - `_headers`    — copied from the template only when the build did not already write one
 *                     (production writes it with a per-mode CSP via `scripts/csp.mjs`); `noindex`
 *                     appends the `X-Robots-Tag` rule the preview/staging sites must send.
 *   - `.well-known/security.txt` — RFC 9116. The repository file carries PLACEHOLDER `Contact`/`Canonical`;
 *                                  production substitutes the owner's real values from `CONTACT_EMAIL`
 *                                  and `PRODUCTION_SITE_URL`, which is the last mile of the A4 owner item.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const NOINDEX_RULE = '\n/*\n  X-Robots-Tag: noindex, nofollow\n';

/** Fill the RFC 9116 placeholders. `contact` may be a bare address or a `mailto:` URI. */
export function securityTxt(template, { contact, siteUrl } = {}) {
  let out = template;
  if (contact) out = out.replace(/^Contact:.*$/m, `Contact: mailto:${String(contact).replace(/^mailto:/i, '')}`);
  if (siteUrl) out = out.replace(/^Canonical:.*$/m, `Canonical: ${String(siteUrl).replace(/\/+$/, '')}/.well-known/security.txt`);
  return out;
}

/** Append the noindex rule once; a second run is a no-op (idempotent). */
export function withNoindex(headers) {
  if (/X-Robots-Tag/.test(headers)) return headers;
  return headers.endsWith('\n') ? headers + NOINDEX_RULE : headers + '\n' + NOINDEX_RULE;
}

/**
 * The served form of security.txt: the placeholder substitution plus the developer-instruction
 * comment lines removed (they are for us, not for a public security.txt), keeping the RFC 9116 fields.
 */
export function servedSecurityTxt(template, opts) {
  return securityTxt(template, opts)
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line) && line.trim() !== '')
    .join('\n') + '\n';
}

/**
 * Assemble the deploy assets into `<root>/<outDir>`. Throws when the directory is not a built site,
 * so a mis-wired workflow fails loudly instead of deploying an HTML-less folder.
 */
export function prepareDeploy({ root, outDir = 'apps/web/out', noindex = false, contact, siteUrl } = {}) {
  const out = resolve(root, outDir);
  if (!existsSync(join(out, 'index.html'))) throw new Error(`not a built site: ${out} (run \`npm run build\` first)`);
  const copied = [];

  copyFileSync(join(root, 'deploy/cloudflare-pages/_redirects'), join(out, '_redirects'));
  copied.push('_redirects');

  const headers = join(out, '_headers');
  if (!existsSync(headers)) { copyFileSync(join(root, 'deploy/cloudflare-pages/_headers'), headers); copied.push('_headers'); }
  if (noindex) {
    const next = withNoindex(readFileSync(headers, 'utf8'));
    writeFileSync(headers, next);
    copied.push('noindex');
  }

  const wellKnown = join(out, '.well-known');
  mkdirSync(wellKnown, { recursive: true });
  writeFileSync(join(wellKnown, 'security.txt'), servedSecurityTxt(readFileSync(join(root, 'deploy/well-known/security.txt'), 'utf8'), { contact, siteUrl }));
  copied.push('.well-known/security.txt');

  return { out, copied };
}
