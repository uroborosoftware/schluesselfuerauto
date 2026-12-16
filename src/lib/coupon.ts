import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { formatPrice } from '@/lib/money';

/**
 * The welcome discount: €5 off one order, in exchange for an e-mail address
 * and permission to mail it. Shared by the browser and the server, so both
 * subtract the same amount.
 *
 * The code is only issued after the address is confirmed (double opt-in, see
 * src/lib/marketing/doubleOptIn.ts). SHOP_COUPON=0 switches the offer off.
 *
 * Checked on 16 December 2026 against the known purchase prices: from €50 no
 * article is sold at a loss with it, also together with the 10% on a second key.
 */
export const COUPON_AMOUNT = 5;
/** The basket (articles and services, incl. btw, before shipping) it is valid from. */
export const COUPON_FROM = 50;

export const couponApplies = (subtotalInc: number) => subtotalInc >= COUPON_FROM;

/** What a contact who asked for the code is filed under in the CRM's leads table. */
export const COUPON_SOURCE = 'webshop_kupon';

/** "€5" or "5 €": a round amount, so without the cents formatPrice would add. */
export const COUPON_AMOUNT_TEXT = MARKET.id === 'de' ? `${COUPON_AMOUNT} €` : `€${COUPON_AMOUNT}`;

/*
 * Exactly what is on screen next to the button, and that the code is given in
 * return for it. Changing a word means a new version: the stored proof is "this
 * person agreed to these words" (src/lib/marketing/consent.ts).
 */
export const COUPON_CONSENT_VERSION = MARKET.id === 'de' ? 'shop-kupon-de-v2' : 'shop-kupon-v2';
export const COUPON_CONSENT_TEXT = `${t('coupon.consentPre')} ${COUPON_AMOUNT_TEXT} ${t('coupon.consentMid')} ${MARKET.brandName} (${SITE_CONFIG.fullName}) ${t('coupon.consent')}`;
export const COUPON_TERMS = `${t('coupon.termsPre')} ${formatPrice(COUPON_FROM)} ${t('coupon.termsPost')}`;

/** One inbox, one code: "jan+1@", "jan+2@" and, at Gmail, "j.an@" all arrive at jan@. */
export function couponEmail(email: string): string {
  const [local = '', domain = ''] = email.trim().toLowerCase().split('@');
  const name = local.split('+')[0] || local;
  return domain === 'gmail.com' || domain === 'googlemail.com' ? `${name.replace(/\./g, '') || name}@gmail.com` : `${name}@${domain}`;
}

/* ── kept in this browser, so the checkout can fill in the address ─────── */

const KEY = 'as24-coupon';
const EVENT = 'as24:coupon';

/** Only the address. The code itself is in the customer's mailbox. */
export function saveCouponEmail(email: string): void {
  try { window.localStorage.setItem(KEY, email); } catch { /* private mode: the code is in the mail */ }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function subscribeCoupon(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
}

export const couponEmailSnapshot = (): string | null => {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
};
