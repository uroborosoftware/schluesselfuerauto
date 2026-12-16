import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import { couponEmail, isPersonalCode } from '@/lib/coupon';
import { consentReady } from '@/lib/marketing/store';
import { reviewsDb } from '@/lib/reviews';

/**
 * WELKOM-7K3QXM9P (WILLKOMMEN-… in Germany): an HMAC of the address it was given to. Nothing is stored to
 * issue one, it cannot be guessed, and it does nothing on a coupon site,
 * because it only works with the same e-mail address at the checkout.
 *
 * It is mailed, and shown on the confirmation page, only after the address is
 * confirmed: having the code is what shows that the inbox is the customer's own.
 */
const PREFIX = MARKET.id === 'de' ? 'WILLKOMMEN' : 'WELKOM';

/**
 * On by default (owner's decision, 16 December 2026, with the double opt-in in
 * src/lib/marketing/doubleOptIn.ts). SHOP_COUPON=0 is off everywhere: no form,
 * no mail, no code accepted.
 */
const enabled = () => process.env.SHOP_COUPON?.trim() !== '0';

const secret = () => process.env.REVIEW_SECRET || process.env.ORDER_WEBHOOK_SECRET || '';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** False leaves the offer off the page: switched off, no code secret, or no way to ask for a confirmation (consentReady). */
export const couponReady = (): boolean => enabled() && Boolean(secret()) && consentReady();

/** Null when switched off or without a secret: then no code is issued and none is accepted. */
export function couponCode(email: string): string | null {
  if (!enabled() || !secret()) return null;
  const mac = createHmac('sha256', secret()).update(`coupon:v1:${couponEmail(email)}`).digest();
  return `${PREFIX}-${Array.from(mac.subarray(0, 8), (b) => ALPHABET[b % ALPHABET.length]).join('')}`;
}

/** "welkom 7k3qxm9p" and "WELKOM-7K3QXM9P" are the same code to a customer. */
const bare = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

const belongsTo = (email: string, code: string): boolean => {
  const want = bare(couponCode(email) ?? '');
  const given = bare(code);
  return want !== '' && want.length === given.length && timingSafeEqual(Buffer.from(want), Buffer.from(given));
};

/**
 * SHA-256 of each KUNDE code without the dash. One line per code; each works for one paid order.
 * Empty on purpose: the codes of the Dutch shop stay there, or each would work once in both.
 */
const PERSONAL_CODES = new Set<string>([]);

async function personalRefusal(code: string): Promise<keyof typeof COUPON_REFUSAL | null> {
  if (!PERSONAL_CODES.has(createHash('sha256').update(bare(code)).digest('hex'))) return 'wrong';
  const db = reviewsDb();
  if (!db) return 'unavailable';
  const { data, error } = await db.from('orders').select('id')
    .contains('items', JSON.stringify([{ couponCode: bare(code) }]))
    .not('status', 'in', '(pending,cancelled)').limit(1);
  if (error) { console.error('Coupon check failed', error.code); return 'unavailable'; }
  return data?.length ? 'used' : null;
}

/** What is kept on the order line for a personal code, so it cannot be used twice. */
export const personalCodeMark = (code: string) => (isPersonalCode(code) ? { couponCode: bare(code) } : {});

export const COUPON_REFUSAL = {
  wrong: t('coupon.err.wrong'),
  unknown: t('coupon.err.unknown'),
  used: t('coupon.err.used'),
  unavailable: t('coupon.err.unavailable'),
};

/** Null when the code may be used; otherwise why not. An unpaid or cancelled order does not use it up. */
export async function couponRefusal(email: string, code: string): Promise<keyof typeof COUPON_REFUSAL | null> {
  if (isPersonalCode(code)) return personalRefusal(code);
  const db = reviewsDb();
  if (!db || !couponCode(email)) return 'unavailable';
  if (!belongsTo(email, code)) return 'unknown';
  // Wide enough for every way of writing this address; which ones are really the same is decided below.
  const [local, domain] = couponEmail(email).split('@');
  const exact = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data, error } = await db
    .from('orders')
    .select('email, items')
    .ilike('email', domain === 'gmail.com' ? `${exact(local[0])}%@g%mail.com` : `${exact(local)}%@${exact(domain)}`)
    .not('status', 'in', '(pending,cancelled)');
  if (error) { console.error('Coupon check failed', error.code); return 'unavailable'; }
  const used = (data ?? []).some((o) => couponEmail(String(o.email ?? '')) === couponEmail(email) && Array.isArray(o.items) && o.items.some((i: { coupon?: number }) => Number(i?.coupon) > 0));
  return used ? 'used' : null;
}
