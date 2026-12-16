import { NextResponse } from 'next/server';
import { mollieKey as getMollieKey } from '@/lib/mollieKey';
import { createClient } from '@supabase/supabase-js';
import { finalizeOrder } from '@/lib/orderFinalize';
import { getShopProductBySlug } from '@/lib/shopCatalog';

/**
 * Mollie payment webhook.
 *
 * Mollie posts only a payment id — never an amount or a status — so the status
 * has to be fetched back from the API. That is deliberate on their side: it
 * means a forged POST cannot mark an order paid, because we always ask Mollie
 * what actually happened.
 *
 * Must be idempotent: Mollie retries until it gets a 200, so the same id can
 * arrive several times. Orders are only ever moved forward, never back.
 */

export const dynamic = 'force-dynamic';

const STATUS_MAP: Record<string, string> = {
  paid: 'paid',
  canceled: 'cancelled',
  expired: 'cancelled',
  failed: 'cancelled',
};

export async function POST(request: Request) {
  const mollieKey = getMollieKey();
  if (!mollieKey) {
    console.error('Webhook received but MOLLIE_API_KEY is not configured');
    return new NextResponse(null, { status: 500 });
  }

  let paymentId: string | null = null;
  try {
    const form = await request.formData();
    const id = form.get('id');
    if (typeof id === 'string') paymentId = id;
  } catch {
    // Mollie sends form-encoded; anything else is not a webhook we recognise.
  }

  if (!paymentId || !/^tr_[A-Za-z0-9]+$/.test(paymentId)) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const res = await fetch(`https://api.mollie.com/v2/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${mollieKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error('Could not read payment back from Mollie', paymentId);
      // 500 so Mollie retries rather than giving up on a transient failure.
      return new NextResponse(null, { status: 500 });
    }

    const payment = await res.json();
    const next = STATUS_MAP[payment.status];
    if (!next) return new NextResponse(null, { status: 200 }); // open/pending

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.storage_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.storage_SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseKey) return new NextResponse(null, { status: 500 });

    const supabase = createClient(supabaseUrl, supabaseKey);

    // By payment id, or by our own order id if storing the payment id failed at checkout.
    const orderId = /^[0-9a-f-]{36}$/i.test(String(payment.metadata?.orderId)) ? String(payment.metadata.orderId) : null;
    const { data: current } = await supabase
      .from('orders')
      .select('id, status, total_inc')
      .or(orderId ? `mollie_payment_id.eq.${paymentId},id.eq.${orderId}` : `mollie_payment_id.eq.${paymentId}`)
      .limit(1)
      .maybeSingle();
    if (!current) return new NextResponse(null, { status: 200 }); // not ours

    /*
     * Refunds and chargebacks arrive on the same webhook while the payment
     * itself stays "paid". Fully refunded or charged back → refunded; the
     * office handles partial refunds by hand.
     */
    const refunded = Number(payment.amountRefunded?.value ?? 0);
    const chargedBack = Number(payment.amountChargedBack?.value ?? 0);
    if (current.status !== 'pending' && refunded + chargedBack >= Number(current.total_inc)) {
      await supabase.from('orders').update({ status: 'refunded' }).eq('id', current.id).neq('status', 'refunded');
      return new NextResponse(null, { status: 200 });
    }

    /*
     * Paid, but for this order and this amount? The payment is read back from
     * Mollie, so a mismatch means our own order row and payment disagree —
     * leave it pending for the office rather than ship on it.
     *
     * 500, not 200. This used to answer 200, which tells Mollie the webhook was
     * handled and to stop retrying — so the one disagreement a human most needs
     * to see became permanent and silent, with the order stuck on pending and
     * nothing left to re-deliver it. A 500 keeps Mollie knocking, and the
     * console.error above is what the office acts on.
     */
    if (
      next === 'paid' &&
      (payment.amount?.currency !== 'EUR' ||
        payment.amount?.value !== Number(current.total_inc).toFixed(2) ||
        payment.metadata?.orderId !== current.id)
    ) {
      console.error('Paid amount or order does not match', paymentId, payment.amount, current.total_inc);
      return new NextResponse(null, { status: 500 });
    }

    /*
     * Only ever advance a pending order. A late "expired" callback must not
     * undo an order that Mollie already reported as paid.
     *
     * The transition, the stock write and the notifications live in
     * finalizeOrder now, because /bedankt has to be able to do exactly the same
     * thing when this webhook never arrives. It is idempotent on that single
     * conditional update, so a retry finding the row already moved reports
     * moved: false and sends nothing.
     */
    await finalizeOrder(supabase, { orderId: current.id, paymentId, next, imageOf: async (slug) => (await getShopProductBySlug(slug, true))?.image ?? null });

    return new NextResponse(null, { status: 200 });
  } catch (err) {
    console.error('Webhook failed', err);
    return new NextResponse(null, { status: 500 });
  }
}
