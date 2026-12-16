import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { slug } from '@/config/market';

/**
 * Personal links in customer mail: /review/<orderId>/<token> and
 * /bestelling/<orderId>/<token>. The token is an HMAC of the order id, so only
 * the customer who got the e-mail can open that order. Without a secret
 * configured, links are not issued at all.
 */
const secret = () => process.env.REVIEW_SECRET || process.env.ORDER_WEBHOOK_SECRET || '';

const sign = (purpose: string, orderId: string): string | null =>
  secret() ? createHmac('sha256', secret()).update(`${purpose}:${orderId}`).digest('base64url').slice(0, 32) : null;

const valid = (purpose: string, orderId: string, token: string): boolean => {
  const want = sign(purpose, orderId);
  return Boolean(want) && want!.length === token.length && timingSafeEqual(Buffer.from(want!), Buffer.from(token));
};

export const reviewToken = (orderId: string) => sign('review', orderId);
export const reviewTokenValid = (orderId: string, token: string) => valid('review', orderId, token);

/** The order's status page and its invoice: /bestelling/<orderId>/<token>[/factuur[/pdf]]. */
export const orderToken = (orderId: string) => sign('order', orderId);
export const orderTokenValid = (orderId: string, token: string) => valid('order', orderId, token);
export const orderUrl = (orderId: string, base: string): string | null => {
  const t = orderToken(orderId);
  return t ? `${base}/${slug('bestelling')}/${orderId}/${t}` : null;
};
