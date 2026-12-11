/**
 * Root fallback for unknown routes outside a route-group not-found. It renders
 * no app chrome but guarantees a Persian/English way out on a static export.
 */
import Link from 'next/link';

export default function RootNotFound() {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <main id="main" style={{ maxInlineSize: '42rem', marginInline: 'auto', padding: 'var(--space-8, 2rem)', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-text-accent, currentColor)' }}>۴۰۴</p>
          <h1>این صفحه پیدا نشد</h1>
          <p>این صفحه پیدا نشد. ممکن است نشانی تغییر کرده باشد.</p>
          <p>This page could not be found. The address may have changed.</p>
          <nav aria-label="خروج‌ها" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-3, 1rem)' }}>
            <Link className="btn btn-primary" href="/fa/">بازگشت به خانه</Link>
            <Link className="btn btn-secondary" href="/fa/works/">آثار میراث</Link>
            <Link className="btn btn-ghost" href="/en/">English home</Link>
          </nav>
        </main>
      </body>
    </html>
  );
}
