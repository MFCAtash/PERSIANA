'use client';
import { useTranslations } from 'next-intl';
import { ArchSkeleton } from '@persiana/ui/components/MediaExperience';
import { Container } from '@persiana/ui/components/primitives';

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
