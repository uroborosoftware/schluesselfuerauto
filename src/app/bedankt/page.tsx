import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import React from 'react';
import { mollieKey } from '@/lib/mollieKey';
import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { finalizeOrder } from '@/lib/orderFinalize';
import { SERVICE_NEEDS, type ServiceOption } from '@/lib/services';
import { getShopProductBySlug } from '@/lib/shopCatalog';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import { formatPrice } from '@/lib/catalog';
import PaidEffects from './PaidEffects';
import TrackView from '@/components/webshop/TrackView';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: `${t('ty.meta')} | ${MARKET.brandName}` },
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

type Line = { slug?: string; sku?: string; service?: ServiceOption; title: string; quantity: number; unitPrice?: number; discount?: number; coupon?: number; lineTotal: number };

/** What happens next when every line of the order used one service that needs explaining; null: the general text is enough. */
function nextSteps(items: Line[]): string[] | null {
  const services = new Set(items.map((l) => l.service));
  const service = services.size === 1 ? [...services][0] : undefined;
  if (service && SERVICE_NEEDS[service]?.oldKey) return [t('ty.next.address'), t('ty.next.send'), t('ty.next.return')];
  if (service === 'cut_only') return [t('ty.next.confirm'), t('ty.next.cut'), t('ty.next.ship')];
  return null;
}

/**
 * Mollie redirects here for every outcome. The status shown is read back from
 * Mollie itself, for display only — the order row is moved by the webhook.
 * The order number is all this page asks for, and people share it (WhatsApp, a
 * parcel label). So nothing personal is shown and there is no signed link to the
 * order page with the address and the invoice: that link is in the e-mail.
 */
async function lookup(orderNumber: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.storage_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.storage_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !/^AS24-\d{2}-[A-Z0-9]{6}$/.test(orderNumber)) return null;
  const supabase = createClient(url, key);
  const { data } = await supabase
    .from('orders')
    .select('id, order_number, status, total_inc, items, mollie_payment_id')
    .eq('order_number', orderNumber)
    .maybeSingle();
  if (!data) return null;

  let status: string = data.status;
  if (status === 'pending' && data.mollie_payment_id && mollieKey()) {
    try {
      const res = await fetch(`https://api.mollie.com/v2/payments/${data.mollie_payment_id}`, {
        headers: { Authorization: `Bearer ${mollieKey()}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      // Same check as the webhook: only "paid" when it is this amount.
      const p = res.ok ? await res.json() : null;
      if (p && (p.status !== 'paid' || p.amount?.value === Number(data.total_inc).toFixed(2))) status = p.status;

      /*
       * Mollie says paid and the amount agrees, so finish the order here.
       *
       * This page is the backstop for a webhook that never arrived. It used to
       * be display-only, which left the webhook as the single thing in the
       * system able to finalise an order — no cron, no reconciliation — so a
       * lost POST meant the customer stood here reading "uw betaling is
       * ontvangen" while the office never learned the order existed. The
       * evidence to prevent that was already on this page; it just went unused.
       *
       * Nothing here trusts the URL: the write only happens on a status this
       * server fetched from Mollie with its own key, for an amount matching our
       * own row, through the same idempotent transition the webhook uses. Safe
       * on every refresh — whichever of the two gets there first does the work
       * and the other is told the row had already moved, so the customer cannot
       * be e-mailed twice nor the stock decremented twice.
       *
       * Never allowed to break the page. Somebody who has just paid must see
       * their confirmation even if the mail provider is down or the stock RPC
       * has not been granted yet: the status above is already right for display,
       * and a failed write is the office's problem, not the customer's.
       */
      if (status === 'paid') {
        try {
          await finalizeOrder(supabase, { orderId: data.id, paymentId: data.mollie_payment_id, next: 'paid', imageOf: async (slug) => (await getShopProductBySlug(slug, true))?.image ?? null });
        } catch (err) {
          console.error('Thank-you page could not finalise order', data.order_number, err);
        }
      }
    } catch {}
  }
  return { ...data, status, items: (Array.isArray(data.items) ? data.items : []) as Line[] };
}

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const number = (Array.isArray(sp.order) ? sp.order[0] : sp.order) ?? '';
  const order = await lookup(number);
  const paid = order && ['paid', 'processing', 'shipped', 'delivered'].includes(order.status);
  const steps = paid ? nextSteps(order.items) : null;
  const failed = order && ['canceled', 'cancelled', 'expired', 'failed'].includes(order.status);

  return (
    <div className={styles.page}>
      {failed && <TrackView event="payment_failed" tag={['step', 'payment_failed']} params={{ status: order.status, value: Number(order.total_inc) }} />}
      {paid ? (
        <>
          <h1 className={styles.title}>{t('ty.paidTitle')}</h1>
          <p className={styles.number}>{order.order_number}</p>
          {steps ? (
            <>
              <h2 className={styles.stepsTitle}>{t('ty.next')}</h2>
              <ol className={styles.steps}>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
            </>
          ) : <p className={styles.text}>{t('ty.paidText')}</p>}
          <ul className={styles.lines}>
            {order.items.map((l, i) => (
              <li key={i}><span>{l.quantity}× {l.title}{l.coupon ? ` (${t('ord.coupon')} −${formatPrice(l.coupon)})` : ''}</span><span>{formatPrice(l.lineTotal)}</span></li>
            ))}
            <li className={styles.total}><span>{t('ty.totalInc')}</span><span>{formatPrice(Number(order.total_inc))}</span></li>
          </ul>
          <p className={styles.text}>
            {t('ty.linkInMail')} <Link href={`/${slug('bestelling-volgen')}`}>{t('ty.trackLink')}</Link> {t('ty.trackWith')}
          </p>
          <PaidEffects
            orderNumber={order.order_number}
            value={Number(order.total_inc)}
            // 5 working days; longer when the old key has to reach us first or a technician comes by.
            deliveryDays={order.items.some((l) => l.service === 'mobile_tech' || (l.service && SERVICE_NEEDS[l.service]?.oldKey)) ? 21 : 7}
            items={order.items.map((l) => ({
              item_id: l.slug ?? l.sku ?? l.title,
              item_name: l.title,
              price: l.unitPrice != null ? l.unitPrice - ((l.discount ?? 0) + (l.coupon ?? 0)) / l.quantity : l.lineTotal / l.quantity,
              quantity: l.quantity,
            }))}
          />
        </>
      ) : failed ? (
        <>
          <h1 className={styles.title}>{t('ty.failedTitle')}</h1>
          <p className={styles.text}>{t('ty.failedText')}</p>
          <Link href={`/${slug('winkelmand')}`} className={styles.cta}>{t('ty.backToCart')}</Link>
        </>
      ) : (
        <>
          <h1 className={styles.title}>{t('ty.pendingTitle')}</h1>
          {order && <p className={styles.number}>{order.order_number}</p>}
          <p className={styles.text}>
            {t('ty.pendingText')} {t('ty.pendingCall')}{' '}
            <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a> {t('shop.listOr')}{' '}
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t('ty.pendingWa')}</a>.
          </p>
        </>
      )}

      <Link href={`/${slug('catalogus')}`} className={styles.more}>{t('cart.continue')}</Link>
    </div>
  );
}
