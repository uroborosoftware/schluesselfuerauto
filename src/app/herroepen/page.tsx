import type { Metadata } from 'next';
import Link from 'next/link';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import WithdrawalForm from './WithdrawalForm';

export const metadata: Metadata = {
  title: t('withdraw.title'),
  robots: { index: false, follow: true },
};

/** The link on the order page carries the order number (?order=…); anything else in it is ignored. */
export default async function WithdrawalPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const { order } = await searchParams;
  const orderNumber = typeof order === 'string' && /^AS24-\d{2}-[A-Z0-9]{6}$/.test(order) ? order : '';
  const policy = MARKET.id === 'de'
    ? `/${slug('widerrufsbelehrung')}`
    : `/${slug('verzending-en-retour')}#retour`;

  return (
    <main className="shop-container" style={{ maxWidth: 680, margin: '0 auto', padding: '2rem 1rem 4rem' }}>
      <h1>{t('withdraw.title')}</h1>
      <p>{t('withdraw.intro')} <Link href={policy}>{t('link.withdrawal')}</Link></p>
      <WithdrawalForm orderNumber={orderNumber} />
    </main>
  );
}
