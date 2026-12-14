import { getTranslations } from 'next-intl/server';
import type { Locale } from '@persiana/shared-utils';
import { Frieze, type Theme } from '@persiana/ui/components/primitives';
import { IranMapBanner } from '@/components/IranMapBanner';
import { Link } from '@/i18n/navigation';

export async function SiteFooter({ locale, theme }: { locale: Locale; theme: Theme }) {
  const [t, n] = await Promise.all([getTranslations({ locale, namespace: 'Footer' }), getTranslations({ locale, namespace: 'Nav' })]);
  return (
    <footer className="site-ftr">
      <div className="wrap">
        <IranMapBanner locale={locale} />
        <Frieze theme={theme} />
        <div className="cols" style={{ marginBlockStart: 'var(--space-8)' }}>
          <div><p className="cap">{t('tagline')}</p></div>
          <div>
            <h2 className="t-h4">{t('explore')}</h2>
            <Link href="/works">{n('works')}</Link>
            <Link href="/kings">{n('kings')}</Link>
            <Link href="/empires">{n('empires')}</Link>
            <Link href="/timeline">{n('timeline')}</Link>
            <Link href="/dynasties">{n('dynasties')}</Link>
            <Link href="/compare">{n('compare')}</Link>
            <Link href="/explore">{t('map')}</Link>
            <Link href="/gallery">{n('gallery')}</Link>
            <Link href="/stories">{n('stories')}</Link>
            <Link href="/journal">{n('journal')}</Link>
          </div>
          <div>
            <h2 className="t-h4">{t('about')}</h2>
            <Link href="/about">{n('about')}</Link>
            <Link href="/contact">{n('contact')}</Link>
            <Link href="/privacy">{n('privacy')}</Link>
            <Link href="/favorites">{n('favorites')}</Link>
            <Link href="/design">{t('designPreview')}</Link>
          </div>
        </div>
        <p className="cap" style={{ marginBlockStart: 'var(--space-8)' }}>{t('imagesNote')}</p>
      </div>
    </footer>
  );
}
