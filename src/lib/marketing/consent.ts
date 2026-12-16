import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';

/**
 * Proof of consent to marketing e-mail (§ 7 Abs. 2 Nr. 2 UWG, Art. 7 Abs. 1
 * DSGVO): the sender has to be able to show who agreed, when, and to which
 * wording, and that it was the owner of the inbox who did. German courts accept
 * a confirmation click for that last part, so consent is stored in two steps:
 *
 *   1. request       the form or the checkout box: wording, time, IP.
 *                    consent_marketing stays false: the request is pending.
 *   2. confirmation  the button behind the link in the confirmation mail: only
 *                    then consent_marketing = true, with its own time and IP.
 *
 * Both steps stay on the row (a lead for the discount code, the order for the
 * checkout box). Columns: supabase/0085_de_sync.sql and 0086_marketing.sql.
 *
 * Changing a wording means a new version: the proof is "this person agreed to
 * these words", not to whatever is there now. Old wordings are in git.
 *
 * Pure module, also used in the browser (CheckoutForm).
 */
export const MARKETING_CONSENT_VERSION = MARKET.id === 'de' ? 'shop-checkout-de-v1' : 'shop-checkout-v2';

/** Exactly what the customer sees next to the (unticked) box in the checkout. */
export const MARKETING_CONSENT_TEXT = `${t('mkt.consentPre')} ${MARKET.brandName} (${SITE_CONFIG.fullName}) ${t('mkt.consentPost')}`;

/** Only a literal true from the browser counts; "on", "true", 1 or a missing field is no consent. */
export const marketingConsentGiven = (value: unknown): boolean => value === true;

/** inet columns: a header value like "unknown" would make the whole write fail. */
const inet = (ip: string | null | undefined) => (ip && /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : null);

/** Cloudflare's own header first: the first x-forwarded-for entry is whatever the visitor sent. */
export const proofIp = (headers: Headers): string | null =>
  inet(headers.get('cf-connecting-ip')) ?? inet(headers.get('x-forwarded-for')?.split(',')[0]?.trim());

/** Starts from nothing: whatever an unconfirmed row said before is not consent. */
export const consentRequest = (version: string, ip: string | null, now = new Date()) => ({
  consent_marketing: false as const,
  consent_at: null,
  consent_ip: null,
  consent_requested_at: now.toISOString(),
  consent_requested_ip: inet(ip),
  consent_text_version: version,
});

export const consentConfirmation = (ip: string | null, now = new Date()) => ({
  consent_marketing: true as const,
  consent_at: now.toISOString(),
  consent_ip: inet(ip),
});

export interface ConsentState {
  consent_marketing?: boolean | null;
  consent_requested_at?: string | null;
  consent_at?: string | null;
}

/** Both steps on record. The flag alone (set by hand, imported, single opt-in) is not enough to mail anybody. */
export const consentConfirmed = (row: ConsentState | null | undefined): boolean =>
  row?.consent_marketing === true && Boolean(row.consent_requested_at) && Boolean(row.consent_at);
