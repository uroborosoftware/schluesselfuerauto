import 'server-only';
import { createHash } from 'crypto';
import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { COUPON_SOURCE, couponEmail } from '@/lib/coupon';
import { couponCode } from '@/lib/couponCode';
import { sendMail } from '@/lib/email';
import { rateLimit } from '@/lib/rateLimit';
import { reviewsDb } from '@/lib/reviews';
import { confirmMail } from './confirmMail';
import { confirmToken, confirmTokenState } from './confirmToken';
import { consentConfirmation, consentConfirmed, consentRequest, MARKETING_CONSENT_VERSION } from './consent';
import { couponMail } from './couponMail';
import { consentReady, isSuppressed, maskEmail } from './store';
import { formatRef, parseRef, unsubscribeHeaders, unsubscribeSecret, unsubscribeToken, type Ref } from './unsubscribeToken';

/**
 * Double opt-in, once, for both doors: the discount form (a lead) and the box
 * in the checkout (an order). What is stored when: src/lib/marketing/consent.ts.
 *
 *   request  → row stays consent_marketing = false, one neutral mail goes out
 *   GET link → the page (src/app/toestemming), which reads and changes nothing
 *   button   → confirmConsent(): consent_marketing = true; only now the code
 */

/** At most three mails a day to one inbox, whoever asks and through whichever door. */
export const inboxLimitOk = async (email: string): Promise<boolean> =>
  (await rateLimit(`korting-mail:${createHash('sha256').update(couponEmail(email)).digest('hex')}`, 3, 86400)).ok;

/** "Was this you?" The only mail that goes out without consent. */
export async function sendConfirmMail(ref: Ref, email: string): Promise<boolean> {
  const token = confirmToken(unsubscribeSecret(), ref, email);
  if (!token) return false;
  return Boolean(await sendMail({ to: email, ...confirmMail(ref.kind, `${SITE_CONFIG.domain}/${slug('toestemming')}/${formatRef(ref)}/${token}`) }));
}

/** The discount code, to a confirmed address only (both callers check). Without an unsubscribe link it does not go out. */
export async function sendCouponCode(ref: Ref, email: string, code: string): Promise<boolean> {
  const token = unsubscribeToken(unsubscribeSecret(), ref, email);
  if (!token) return false;
  const link = `${formatRef(ref)}/${token}`;
  return Boolean(await sendMail({
    to: email,
    ...couponMail(code, `${SITE_CONFIG.domain}/${slug('afmelden')}/${link}`),
    headers: unsubscribeHeaders(`${SITE_CONFIG.domain}/api/afmelden/${link}`),
  }));
}

/**
 * The ticked box in the checkout. Runs after the answer to the customer (after()
 * in /api/checkout) and never throws: whatever goes wrong here, the order is the
 * order. Nothing is stored or mailed for an address that unsubscribed.
 */
export async function requestOrderConsent(orderId: string, email: string, ip: string | null): Promise<void> {
  try {
    const db = reviewsDb();
    if (!consentReady() || !db) { console.error('Marketing consent not stored: not configured', orderId); return; }
    if ((await isSuppressed(email)) !== false) return;
    if (!(await inboxLimitOk(email))) return;
    const { error } = await db.from('orders').update(consentRequest(MARKETING_CONSENT_VERSION, ip)).eq('id', orderId);
    if (error) { console.error('Marketing consent not stored (has supabase/0086_marketing.sql run?)', orderId, error.code); return; }
    await sendConfirmMail({ kind: 'o', id: orderId }, email);
  } catch (err) {
    console.error('Marketing consent failed', orderId, err);
  }
}

export type ConfirmResult =
  | { ok: true; email: string; code: string | null; mailed: boolean }
  | { ok: false; reason: 'invalid' | 'expired' | 'suppressed' | 'error' };

/**
 * The button on the confirmation page. The address is read from the row the link
 * names and the token is recomputed with it, so a link confirms only the address
 * it was mailed to. Pressing twice is harmless: the first time and IP are the proof.
 */
export async function confirmConsent(refRaw: string, token: string, ip: string | null): Promise<ConfirmResult> {
  const ref = parseRef(refRaw);
  const db = reviewsDb();
  if (!ref) return { ok: false, reason: 'invalid' };
  if (!db) return { ok: false, reason: 'error' };
  const table = ref.kind === 'o' ? 'orders' : 'leads';
  const { data: row, error } = await db.from(table).select('*').eq('id', ref.id).maybeSingle();
  if (error) { console.error('Confirmation: row unreadable', table, error.code); return { ok: false, reason: 'error' }; }
  const email = typeof row?.email === 'string' ? row.email : '';
  const state = confirmTokenState(unsubscribeSecret(), ref, email, token);
  if (state !== 'ok') return { ok: false, reason: state };
  if (!row.consent_requested_at) return { ok: false, reason: 'invalid' };

  // Unsubscribed after asking: an older link in the inbox must not switch the mail back on.
  const off = await isSuppressed(email);
  if (off !== false) return { ok: false, reason: off ? 'suppressed' : 'error' };

  const isCoupon = ref.kind === 'l' && row.source === COUPON_SOURCE;
  const code = isCoupon ? couponCode(email) : null;
  // The code is what the consent is given for. Offer switched off in the meantime: no code, so no consent either.
  if (ref.kind === 'l' && !code) return { ok: false, reason: 'error' };

  let mailed = false;
  if (!consentConfirmed(row)) {
    const { data: changed, error: failed } = await db.from(table).update(consentConfirmation(ip)).eq('id', ref.id).eq('consent_marketing', false).select('id');
    if (failed) { console.error('Confirmation not stored', table, failed.code); return { ok: false, reason: 'error' }; }
    // Two presses at once: only the one that changed the row sends the mail.
    if (code && changed?.length) mailed = await sendCouponCode(ref, email, code);
  }
  return { ok: true, email: maskEmail(email), code, mailed };
}
