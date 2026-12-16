import 'server-only';
import { mollieKey } from '@/lib/mollieKey';

export interface PaymentState {
  /** open | pending | authorized | paid | canceled | expired | failed */
  status: string;
  /** Null until the customer picked one on Mollie's page. */
  method: string | null;
  /** Mollie's own payment page, only while the payment can still be made. */
  checkoutUrl: string | null;
}

/** What Mollie says about a payment now. Null when that cannot be found out. Read only. */
export async function paymentState(paymentId: string | null | undefined): Promise<PaymentState | null> {
  const key = mollieKey();
  if (!key || !paymentId || !/^tr_[A-Za-z0-9]+$/.test(paymentId)) return null;
  try {
    const res = await fetch(`https://api.mollie.com/v2/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const p = await res.json();
    return { status: String(p.status), method: typeof p.method === 'string' ? p.method : null, checkoutUrl: p._links?.checkout?.href ?? null };
  } catch {
    return null;
  }
}
