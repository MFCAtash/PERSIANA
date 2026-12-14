'use client';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@persiana/ui/components/Button';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { reportClientError } from '@/lib/monitoring/client';

/** 500 page (static export: this is the client error boundary). The error is reported only when a monitoring endpoint is configured at build time (default off — see docs/MONITORING.fa.md); the digest is shown so it can be quoted in a report. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('ErrorPage');
  useEffect(() => { void reportClientError(error, error.digest); }, [error]);
  return (
    <Container prose className="sec" role="alert">
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <div className="cta">
        <Button onClick={reset}>{t('retry')}</Button>
        <Link className="btn btn-secondary" href="/">{t('home')}</Link>
      </div>
      {error.digest ? <p className="note">{t('code', { code: error.digest })}</p> : null}
    </Container>
  );
}
