import type { Metadata } from 'next';
import InfoPage from '@/components/webshop/InfoPage';
import { SITE_CONFIG } from '@/config/site.config';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { findOrder } from './actions';

export const metadata: Metadata = {
  title: t('track.title'),
  description: t('track.desc'),
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('bestelling-volgen')}` },
  robots: { index: false, follow: true },
};

const field: React.CSSProperties = { width: '100%', padding: '.7rem .8rem', border: '1.5px solid var(--shop-line, #e5e7eb)', borderRadius: 'var(--shop-radius)', fontSize: '1rem', boxSizing: 'border-box' };

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <InfoPage crumb={t('track.title')} title={t('track.h1')} lead={t('track.lead')}>
      <form action={findOrder} style={{ display: 'grid', gap: '.9rem', maxWidth: 420 }}>
        {error && (
          <p role="alert" style={{ background: '#fbe9e6', border: '1px solid #f0bdb2', color: '#a01f16', borderRadius: 'var(--shop-radius)', padding: '.7rem .8rem', margin: 0 }}>
            {error === 'limit' ? t('track.tooMany') : t('track.notFound')}
          </p>
        )}
        <label>{t('withdraw.orderNumber')}<input name="order" required placeholder="AS24-26-ABC123" autoComplete="off" style={field} /></label>
        <label>{t('track.postcode')}<input name="postcode" required placeholder={MARKET.postcodeExample} autoComplete="postal-code" style={field} /></label>
        <button type="submit" style={{ background: 'var(--shop-accent)', color: '#fff', border: 'none', padding: '.9rem 1rem', borderRadius: 'var(--shop-radius)', fontWeight: 700, fontSize: '1rem', cursor: 'pointer' }}>{t('track.submit')}</button>
      </form>
      <p>{t('track.noMail')} <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a> — {t('track.noMail2')}</p>
    </InfoPage>
  );
}
