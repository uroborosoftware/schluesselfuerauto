import { createHmac, timingSafeEqual } from 'crypto';

/**
 * The signed part of an unsubscribe link: /afmelden/<ref>/<token>.
 *
 * <ref> names the record the mail was about — `o-<order uuid>` or
 * `l-<lead uuid>` — so the link carries no e-mail address (links end up in
 * proxy logs and browser history). The token is an HMAC over the ref AND the
 * address that record holds, so:
 *   - nobody can make a link for a record without the secret;
 *   - a link only ever unsubscribes the address it was made for: the server
 *     reads the address from the record and recomputes the token with it.
 *
 * The secret is passed in, not read here, so the checks can run without any
 * environment. A missing secret yields no token and no link — and a flow that
 * cannot put an unsubscribe link in its mail does not send.
 */

export type RefKind = 'o' | 'l';
export interface Ref { kind: RefKind; id: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function formatRef(ref: Ref): string {
  return `${ref.kind}-${ref.id.toLowerCase()}`;
}

export function parseRef(raw: string): Ref | null {
  const m = /^([ol])-(.+)$/.exec(raw);
  if (!m || !UUID.test(m[2])) return null;
  return { kind: m[1] as RefKind, id: m[2].toLowerCase() };
}

export const normalEmail = (email: string) => email.trim().toLowerCase();

export function unsubscribeToken(secret: string, ref: Ref, email: string): string | null {
  if (!secret || secret.length < 16 || !email) return null;
  return createHmac('sha256', secret)
    .update(`unsubscribe:v1:${formatRef(ref)}:${normalEmail(email)}`)
    .digest('base64url')
    .slice(0, 32);
}

export function unsubscribeTokenValid(secret: string, ref: Ref, email: string, token: string): boolean {
  const want = unsubscribeToken(secret, ref, email);
  if (!want || typeof token !== 'string' || token.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(want), Buffer.from(token));
}

/** The secret in production. Its own variable: a leaked review secret must not unsubscribe people. */
export const unsubscribeSecret = () => process.env.MARKETING_LINK_SECRET ?? '';

/** RFC 8058 one-click unsubscribe: Gmail and Yahoo show their own button with it. Takes the /api/afmelden address. */
export const unsubscribeHeaders = (oneClickUrl: string): Record<string, string> => ({
  'List-Unsubscribe': `<${oneClickUrl}>`,
  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
});
