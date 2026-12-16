import { createHmac, timingSafeEqual } from 'crypto';
import type { SuppressionReason } from './flows';

/**
 * Resend signs its webhooks the Svix way: HMAC-SHA256 over
 * "<svix-id>.<svix-timestamp>.<raw body>" with the base64 part of the
 * "whsec_…" secret as key; the svix-signature header holds one or more
 * "v1,<base64>" values separated by spaces. Done by hand here so the shop does
 * not take a dependency for twenty lines, and so the checks can prove a forged
 * or stale call is refused.
 */
const TOLERANCE_SECONDS = 5 * 60;

export function svixSign(secret: string, id: string, timestamp: string, body: string): string {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  return createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64');
}

export function svixVerify(
  secret: string,
  { id, timestamp, signature }: { id: string | null; timestamp: string | null; signature: string | null },
  body: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
  if (!secret || !id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > TOLERANCE_SECONDS) return false;
  const want = Buffer.from(svixSign(secret, id, timestamp, body));
  return signature.split(' ').some((part) => {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) return false;
    const got = Buffer.from(sig);
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

type Payload = { type?: string; created_at?: string; data?: { email_id?: string; to?: string[] | string; bounce?: { type?: string } } } | null;

/**
 * What a Resend event means for the suppression list, or null for events that
 * change nothing. A temporary bounce is not a reason to stop mailing someone.
 */
export function suppressionFromEvent(event: unknown): { email: string; reason: SuppressionReason } | null {
  const e = event as Payload;
  const to = Array.isArray(e?.data?.to) ? e.data.to[0] : e?.data?.to;
  if (typeof to !== 'string' || !to.includes('@')) return null;
  if (e?.type === 'email.complained') return { email: to, reason: 'complained' };
  if (e?.type === 'email.bounced') {
    const kind = (e.data?.bounce?.type ?? '').toLowerCase();
    // Resend reports "Permanent" / "Transient"; when it does not say, a bounce is treated as permanent.
    return kind && kind !== 'permanent' ? null : { email: to, reason: 'bounced' };
  }
  return null;
}

/**
 * Delivery only. Opens and clicks are deliberately not in this list (the Dutch
 * shop stores them): measuring them needs consent of its own in Germany
 * (§ 25 TDDDG), nobody is asked for it, and the privacy policy says we do not.
 */
export const EVENT_TYPES = ['delivered', 'bounced', 'complained', 'delivery_delayed'];

export function marketingEventFromPayload(event: unknown): { type: string; providerId: string; occurredAt: string } | null {
  const e = event as Payload;
  const type = (e?.type ?? '').replace(/^email\./, '');
  const providerId = e?.data?.email_id;
  if (!EVENT_TYPES.includes(type) || typeof providerId !== 'string') return null;
  const when = new Date(e?.created_at ?? Date.now());
  return { type, providerId, occurredAt: (Number.isNaN(when.getTime()) ? new Date() : when).toISOString() };
}
