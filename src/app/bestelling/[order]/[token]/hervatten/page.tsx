import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { paymentState } from '@/lib/molliePayment';
import { orderTokenValid } from '@/lib/reviewToken';
import { reviewsDb } from '@/lib/reviews';
import type { ServiceOption } from '@/lib/services';
import ResumeCheckout from './ResumeCheckout';

export const metadata: Metadata = { title: { absolute: `${t('resume.meta')} | ${MARKET.brandName}` }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const cta: React.CSSProperties = { display: 'inline-block', background: 'var(--shop-accent)', color: '#fff', padding: '.8rem 1.2rem', borderRadius: 'var(--shop-radius)', fontWeight: 700, textDecoration: 'none' };

/**
 * /bestellung/<id>/<token>/fortsetzen: the button in the unfinished-checkout
 * mail. Only for an order that is still pending. It charges nothing and changes
 * no order:
 *   - the Mollie payment can still be made: on to that same payment, so there is
 *     never a second order or a second charge;
 *   - a bank transfer is under way, or the payment is being processed: say so;
 *   - the payment is dead: the articles go back into the basket, and the normal
 *     checkout makes a new order at today's prices;
 *   - Mollie cannot be asked: say so. Guessing could make somebody pay twice.
 */
export default async function ResumePage({ params }: { params: Promise<{ order: string; token: string }> }) {
  const { order: orderId, token } = await params;
  if (!orderTokenValid(orderId, token)) notFound();
  const db = reviewsDb();
  if (!db) notFound();
  const { data: o } = await db.from('orders').select('id, status, items, mollie_payment_id').eq('id', orderId).maybeSingle();
  if (!o) notFound();

  const payment = o.status === 'pending' ? await paymentState(o.mollie_payment_id) : null;
  const view =
    ['paid', 'processing', 'shipped', 'delivered'].includes(o.status) || payment?.status === 'paid' ? 'paid'
    : o.status !== 'pending' ? 'closed'
    : !payment ? 'unknown'
    : ['pending', 'authorized'].includes(payment.status) || (payment.status === 'open' && payment.method === 'banktransfer') ? 'waiting'
    : payment.status === 'open' ? (payment.checkoutUrl ? 'open' : 'unknown')
    : 'basket';

  if (view === 'basket') {
    const lines = (Array.isArray(o.items) ? o.items : []) as { slug?: string; quantity?: number; service?: ServiceOption }[];
    return <ResumeCheckout lines={lines.flatMap((l) => (l.slug ? [{ slug: l.slug, quantity: l.quantity ?? 1, service: l.service ?? 'product_only' }] : []))} />;
  }
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '2rem 1.25rem 4rem', color: '#0f172a' }}>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{t(`resume.${view}`)}</h1>
      <p style={{ margin: '.6rem 0 1.4rem', lineHeight: 1.6 }}>{t(`resume.${view}.p`)}</p>
      {view === 'open' ? <a href={payment!.checkoutUrl!} style={cta}>{t('resume.pay')}</a>
        : view === 'closed' ? <Link href={`/${slug('catalogus')}`} style={cta}>{t('shop.toCatalogue')}</Link>
        : <Link href={`/${slug('bestelling')}/${o.id}/${token}`} style={cta}>{t('resume.status')}</Link>}
    </div>
  );
}
