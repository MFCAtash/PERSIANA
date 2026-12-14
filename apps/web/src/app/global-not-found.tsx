import type { Metadata } from 'next';
import Link from 'next/link';
import '@persiana/design-tokens/tokens.css';
import '@persiana/design-tokens/maqams.css';

/**
 * Global 404 for unmatched URLs. This app has multiple root layouts with a top-level
 * `[locale]` segment, so — per the Next.js not-found guide — a segment-level not-found
 * cannot compose a consistent global page; `global-not-found` renders standalone instead.
 * It must return a full HTML document; the design tokens are imported here (no layout runs)
 * and the lapis-night maqam supplies the palette, so colours stay token-driven (ds:audit
 * forbids literals). Bilingual by necessity: outside a layout there is no locale to read.
 */
export const metadata: Metadata = {
  title: '۴۰۴ — صفحه‌ای پیدا نشد | میراث پارسی',
  description: 'صفحهٔ درخواستی یافت نشد. | The requested page could not be found.',
};

export default function GlobalNotFound() {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" data-maqam="lapis-night">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          backgroundColor: 'var(--color-bg-canvas)',
          color: 'var(--color-text-primary)',
          fontFamily: 'Tahoma, Arial, sans-serif',
          textAlign: 'center',
          padding: '2rem 1rem',
          boxSizing: 'border-box',
        }}
      >
        <main style={{ maxWidth: '34rem' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', letterSpacing: '0.2em', color: 'var(--color-text-accent)' }}>404</p>
          <h1 style={{ margin: '0.75rem 0 0', fontSize: '1.6rem', fontWeight: 700 }}>صفحه‌ای پیدا نشد</h1>
          <p style={{ margin: '0.75rem 0 0', lineHeight: 1.9, color: 'var(--color-text-secondary)' }}>
            نشانی که دنبالش بودید در میراث پارسی وجود ندارد یا جابه‌جا شده است.
          </p>
          <p lang="en" dir="ltr" style={{ margin: '0.5rem 0 0', lineHeight: 1.9, color: 'var(--color-text-secondary)' }}>
            The page you are looking for does not exist or has moved.
          </p>
          <nav aria-label="خانه" style={{ marginTop: '1.75rem', display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/fa/"
              style={{
                display: 'inline-block',
                padding: '0.65rem 1.4rem',
                borderRadius: '999px',
                backgroundColor: 'var(--color-accent-primary)',
                color: 'var(--color-text-on-accent)',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              خانه (فارسی)
            </Link>
            <Link
              href="/en/"
              lang="en"
              style={{
                display: 'inline-block',
                padding: '0.65rem 1.4rem',
                borderRadius: '999px',
                border: '1px solid var(--color-accent-primary)',
                color: 'var(--color-text-accent-strong)',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              Home (English)
            </Link>
          </nav>
        </main>
      </body>
    </html>
  );
}
