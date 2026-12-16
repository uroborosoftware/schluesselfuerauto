import { createHmac, timingSafeEqual } from 'crypto';
import { formatRef, normalEmail, type Ref } from './unsubscribeToken';

/**
 * The signed part of the confirmation link: /anmeldung-bestaetigen/<ref>/<token>.
 *
 * Same scheme and secret as unsubscribeToken.ts, with its own purpose string,
 * so a token for one job is worthless for the other. The expiry is readable in
 * the token and covered by the signature: "<expiry, base 36>-<mac>".
 */
export const CONFIRM_DAYS = 7;

const mac = (secret: string, ref: Ref, email: string, exp: string) =>
  createHmac('sha256', secret).update(`confirm:v1:${formatRef(ref)}:${normalEmail(email)}:${exp}`).digest('base64url').slice(0, 32);

export function confirmToken(secret: string, ref: Ref, email: string, now = Date.now()): string | null {
  if (!secret || secret.length < 16 || !email) return null;
  const exp = Math.floor(now / 1000 + CONFIRM_DAYS * 86400).toString(36);
  return `${exp}-${mac(secret, ref, email, exp)}`;
}

export function confirmTokenState(secret: string, ref: Ref, email: string, token: string, now = Date.now()): 'ok' | 'expired' | 'invalid' {
  const m = typeof token === 'string' ? /^([0-9a-z]{1,10})-([A-Za-z0-9_-]{32})$/.exec(token) : null;
  if (!m || !secret || secret.length < 16 || !email) return 'invalid';
  if (!timingSafeEqual(Buffer.from(mac(secret, ref, email, m[1])), Buffer.from(m[2]))) return 'invalid';
  return parseInt(m[1], 36) * 1000 >= now ? 'ok' : 'expired';
}
