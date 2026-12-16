import { MARKET } from '@/config/market';
import { PROD_HOSTNAMES, readConsent } from '@/lib/consent';

/*
 * Google Customer Reviews: after payment Google asks the buyer, in its own
 * dialog, whether it may mail a short survey once the parcel has arrived.
 *
 * /bedankt only knows the order number and deliberately shows nothing personal,
 * so the address is kept in this tab by the checkout and never comes from the server.
 * Google receives it as soon as the dialog opens, hence only after marketing consent.
 */
const BUYER_KEY = 'as24_review_buyer';
/** Merchant Center of the Dutch shop. Germany has none yet, so nothing is asked or sent there. */
const MERCHANT_ID = MARKET.id === 'nl' ? 5879414337 : null;

export function rememberBuyer(email: string, country: string): void {
  if (!MERCHANT_ID) return;
  try { sessionStorage.setItem(BUYER_KEY, JSON.stringify({ email, country })); } catch {}
}

/** Today plus a number of days as YYYY-MM-DD. */
export const dayFromNow = (days: number, now = Date.now()): string => new Date(now + days * 86_400_000).toISOString().slice(0, 10);

export function offerGoogleReview(orderNumber: string, deliveryDays: number): void {
  if (!MERCHANT_ID) return;
  let buyer: { email?: string; country?: string } = {};
  try {
    buyer = JSON.parse(sessionStorage.getItem(BUYER_KEY) ?? '{}');
    sessionStorage.removeItem(BUYER_KEY);
  } catch {}
  if (!buyer.email || !buyer.country || !readConsent()?.marketing || !PROD_HOSTNAMES.includes(window.location.hostname)) return;

  type Gapi = { load: (name: string, done: () => void) => void; surveyoptin: { render: (o: object) => void } };
  const w = window as unknown as { gapi?: Gapi; renderOptIn?: () => void; ___gcfg?: object };
  w.___gcfg = { lang: 'nl' };
  w.renderOptIn = () => w.gapi?.load('surveyoptin', () => w.gapi?.surveyoptin.render({
    merchant_id: MERCHANT_ID,
    order_id: orderNumber,
    email: buyer.email,
    delivery_country: buyer.country,
    estimated_delivery_date: dayFromNow(deliveryDays),
  }));
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://apis.google.com/js/platform.js?onload=renderOptIn';
  document.head.appendChild(script);
}
