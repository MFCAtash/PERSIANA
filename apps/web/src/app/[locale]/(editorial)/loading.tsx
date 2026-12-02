'use client';
import { useTranslations } from 'next-intl';
import { ArchSkeleton, Container } from '@persiana/ui';

export default function Loading() {
  const t = useTranslations('Common');
  return (
    <Container className="sec" aria-busy="true" aria-live="polite">
      <section>
        <ArchSkeleton lines={3} />
        <span className="ui-vh">{t('loading')}</span>
      </section>
    </Container>
  );
}
