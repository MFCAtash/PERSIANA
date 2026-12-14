'use client';
import { useTranslations } from 'next-intl';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('NotFound');
  return (
    <Container prose className="sec">
      <Overline>404</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <div className="cta">
        <Link className="btn btn-primary" href="/">{t('home')}</Link>
        <Link className="btn btn-secondary" href="/works">{t('works')}</Link>
      </div>
    </Container>
  );
}
