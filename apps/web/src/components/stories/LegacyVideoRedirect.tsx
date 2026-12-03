'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';

/** Client half of the legacy /video route: sends old bookmarks to Stories. */
export function LegacyVideoRedirect() {
  const t = useTranslations('Stories');
  const router = useRouter();

  useEffect(() => {
    router.replace('/stories');
  }, [router]);

  return (
    <>
      <p className="lead">{t('legacyNote')}</p>
      <p>
        <Link className="btn btn-primary" href="/stories">
          {t('browseStories')}
        </Link>
      </p>
    </>
  );
}
