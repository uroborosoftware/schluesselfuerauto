import type { SupabaseClient } from '@supabase/supabase-js';
import { sendMail, orderConfirmation, orderNotification } from '@/lib/email';
import { notifySlackOrder } from '@/lib/slack';

export interface OrderLine {
  slug?: string;
  sku?: string;
  title: string;
  quantity: number;
  lineTotal: number;
}

/**
 * Move one order forward, exactly once, and do everything that depends on it.
 *
 * This used to live inline in the Mollie webhook, which made the webhook the
 * only thing in the system able to finalise a paid order: no cron, no
 * reconciliation, no second chance. If that single POST was lost — Mollie
 * exhausting its retries, the parent rewrite not forwarding it, an outage
 * spanning the window — the customer was charged and told it worked, and the
 * office never heard about the order at all.
 *
 * So it lives here instead, and /bedankt calls it too. That page already reads
 * the real status back from Mollie to decide what to tell the customer, so it
 * already holds the evidence needed to move the row; it just used to throw it
 * away. The customer returning from their bank is now the backstop for the
 * webhook, and it is the one moment we know for certain somebody is watching.
 *
 * Everything here hangs off ONE conditional update (`.eq('status','pending')`).
 * Postgres picks the winner, so concurrent callers — a webhook retry and a page
 * refresh arriving together — cannot both pass. The caller that matched zero
 * rows gets `moved: false` and does nothing further. That is what stops a
 * customer being e-mailed twice, and it is why the mail and the stock write sit
 * after the update rather than beside it.
 */
export async function finalizeOrder(
  supabase: SupabaseClient,
  { orderId, paymentId, next }: { orderId: string; paymentId?: string | null; next: string }
): Promise<{ moved: boolean }> {
  const { data: updated, error } = await supabase
    .from('orders')
    .update({
      status: next,
      paid_at: next === 'paid' ? new Date().toISOString() : null,
      ...(paymentId ? { mollie_payment_id: paymentId } : {}),
    })
    .eq('id', orderId)
    .eq('status', 'pending')
    .select(
      'order_number, name, email, phone, street, postcode, city, items, total_inc, shipping_cost, needs_technician'
    );

  // Thrown, not swallowed: the caller decides whether to ask Mollie to retry.
  if (error) {
    console.error('Order status update failed', orderId, error);
    throw error;
  }

  const order = next === 'paid' ? updated?.[0] : undefined;
  if (!order) return { moved: false };

  const items = Array.isArray(order.items) ? (order.items as OrderLine[]) : [];
  const payload = { ...order, items } as Parameters<typeof orderConfirmation>[0];

  /*
   * Stock first, then the notifications.
   *
   * Nothing in the shop ever reduced stock_quantity. Checkout refused a line
   * when the quantity was already too low (api/checkout/route.ts), but no code
   * path anywhere wrote the column back. With track_stock on and one unit left,
   * every buyer passed that check and every buyer was charged — not a race, a
   * standing condition.
   *
   * Deliberately not fatal. An order that is paid for is paid for; a stock
   * number that failed to move is an inventory problem for the office, not a
   * reason to make Mollie retry a payment we have correctly recorded. Same
   * reasoning the mail below already followed.
   *
   * Lines without a slug (a hand-added service, a legacy order) are skipped
   * rather than guessed at: product_overrides is keyed by slug and nothing else
   * identifies the row.
   */
  await Promise.allSettled(
    items
      .filter((l) => l.slug && l.quantity > 0)
      .map((l) =>
        supabase
          .rpc('decrement_product_stock', { p_slug: l.slug, p_qty: l.quantity })
          .then(({ error: rpcError }) => {
            if (rpcError) console.error('Stock decrement failed', l.slug, l.quantity, rpcError);
          })
      )
  );

  await Promise.allSettled([
    sendMail(orderConfirmation(payload)),
    sendMail(orderNotification({ ...payload, phone: order.phone ?? null })),
    notifySlackOrder({ ...payload, phone: order.phone ?? null }),
  ]);

  return { moved: true };
}
