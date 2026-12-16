import 'server-only';
import { COUPON_SOURCE, couponEmail } from '@/lib/coupon';
import { rateLimitConfigured } from '@/lib/rateLimit';
import { reviewsDb as serviceDb } from '@/lib/reviews';
import type { FlowId, LeadRow, OrderRow, SendRow, Snapshot, SuppressionReason, SuppressionRow } from './flows';
import { normalEmail, parseRef, unsubscribeSecret, unsubscribeTokenValid } from './unsubscribeToken';

/**
 * Database side of e-mail marketing, with the service-role key (same client as
 * the reviews). Tables and columns: supabase/0085_de_sync.sql (leads, the
 * suppression list) and supabase/0086_marketing.sql (the rest).
 *
 * Before 0086 has run:
 *   - the checkout works as before; a ticked box is logged as lost, not stored;
 *   - unsubscribing still works;
 *   - loadSnapshot throws, so the runner sends nothing.
 */

/**
 * Whether consent can be asked for at all. Without the limiter the forms would
 * mail anyone as often as somebody likes; without the link secret there is no
 * confirmation link and no unsubscribe link. False: no form, no box in the checkout.
 */
export const consentReady = (): boolean =>
  Boolean(unsubscribeSecret().length >= 16 && process.env.RESEND_API_KEY && serviceDb())
  && (rateLimitConfigured || process.env.NODE_ENV !== 'production');

const missing = (e: { code?: string } | null) => Boolean(e?.code && ['42703', 'PGRST204', '42P01', 'PGRST205'].includes(e.code));
/** For ilike: an address may contain "_" or "%", which LIKE would read as wildcards. */
const likeExact = (email: string) => normalEmail(email).replace(/[\\%_]/g, (c) => `\\${c}`);

/** Null when the list cannot be read: then nobody may be mailed. */
export async function isSuppressed(email: string): Promise<boolean | null> {
  const db = serviceDb();
  if (!db) return null;
  const { data, error } = await db.from('marketing_suppressions').select('email').in('email', [normalEmail(email), couponEmail(email)]).limit(1).maybeSingle();
  if (error) { console.error('Suppression list unreadable', error.code); return null; }
  return Boolean(data);
}

/** Adds an address to the suppression list. Never downgrades: a complaint stays a complaint. */
export async function suppress(email: string, reason: SuppressionReason, source: string): Promise<boolean> {
  const db = serviceDb();
  if (!db) return false;
  const { error } = await db
    .from('marketing_suppressions')
    .upsert([{ email: normalEmail(email), reason, source }], { onConflict: 'email', ignoreDuplicates: true });
  if (error) console.error('Suppression not stored', reason, source, error.code);
  // The address is also no longer "consented" anywhere it was. The dates stay: they prove the mails until now were allowed.
  const pattern = likeExact(email);
  const off = await Promise.all(
    ['orders', 'leads'].map((table) => db.from(table).update({ consent_marketing: false }).ilike('email', pattern).eq('consent_marketing', true))
  );
  for (const { error: offError } of off) if (offError && !missing(offError)) console.error('Consent switch-off failed', offError.code);
  return !error;
}

export type UnsubscribeResult = { ok: true; email: string; stored: boolean } | { ok: false };

/**
 * The unsubscribe link, checked and carried out. The address is read from the
 * order or lead the link names and the token is recomputed with it, so a link
 * can only ever unsubscribe the address it was made for. It keeps working after
 * the code or the flows are switched off.
 */
export async function unsubscribe(refRaw: string, token: string): Promise<UnsubscribeResult> {
  const ref = parseRef(refRaw);
  const db = serviceDb();
  if (!ref || !db) return { ok: false };
  const { data } = await db.from(ref.kind === 'o' ? 'orders' : 'leads').select('email').eq('id', ref.id).maybeSingle();
  const email = typeof data?.email === 'string' ? data.email : '';
  if (!email || !unsubscribeTokenValid(unsubscribeSecret(), ref, email, token)) return { ok: false };
  const stored = await suppress(email, 'unsubscribed', ref.kind === 'o' ? 'link:order' : 'link:lead');
  return { ok: true, email: normalEmail(email), stored };
}

/** Shown on the page: "j***@gmail.com", enough to recognise, not enough to harvest. */
export const maskEmail = (email: string) => email.replace(/^(.)[^@]*(@.*)$/, '$1***$2');

/* ── the daily run ─────────────────────────────────────────────────────── */

/** Every row, page by page: the API cuts one answer off at 1000 rows, and a cut-off suppression list would mail people who unsubscribed. */
async function all<T>(what: string, page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const { data, error } = await page(out.length, out.length + 999);
    if (error) throw new Error(`${what} unreadable (${error.code ?? error.message})${missing(error) ? '; run supabase/0085_de_sync.sql and supabase/0086_marketing.sql' : ''}`);
    const rows = (data ?? []) as T[];
    if (!rows.length) return out;
    out.push(...rows);
  }
}

const ORDER_COLS = 'id, order_number, status, email, name, items, created_at, paid_at, shipped_at, delivered_at, return_requested_at, mollie_payment_id, consent_marketing, consent_requested_at, consent_at';

/** Everything the planner decides on. Throws when any of it cannot be read: a plan on half the facts could mail the wrong person. */
export async function loadSnapshot(now = new Date()): Promise<Snapshot> {
  const db = serviceDb();
  if (!db) throw new Error('database not configured');
  const since = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

  const suppressions = await all<SuppressionRow>('marketing_suppressions', (a, b) => db.from('marketing_suppressions').select('email, reason, created_at').order('email').range(a, b));
  const sends = await all<SendRow>('marketing_sends', (a, b) => db.from('marketing_sends').select('flow, ref, email, sent_at').gte('sent_at', since(400)).order('id').range(a, b));
  // All orders, not only the consented ones: "bought again" and "code already used" look at the others too.
  const orders = await all<OrderRow>('orders', (a, b) => db.from('orders').select(ORDER_COLS).gte('created_at', since(400)).order('id').range(a, b));
  const leads = await all<LeadRow>('leads', (a, b) => db.from('leads').select('id, email, source, consent_marketing, consent_requested_at, consent_at')
    .eq('source', COUPON_SOURCE).eq('consent_marketing', true).gte('consent_at', since(30)).order('id').range(a, b));

  const reviewedOrderIds: string[] = [];
  const ids = orders.filter((o) => o.consent_marketing === true).map((o) => o.id);
  for (let i = 0; i < ids.length; i += 100) {
    const rows = await all<{ order_id: string }>('product_reviews', (a, b) => db.from('product_reviews').select('order_id').in('order_id', ids.slice(i, i + 100)).order('id').range(a, b));
    reviewedOrderIds.push(...rows.map((r) => r.order_id));
  }
  return { now, orders, leads, reviewedOrderIds, suppressions, sends };
}

/** Before the mail goes out. The unique key on (flow, ref) is what stops a second one when two runs overlap. */
export async function claimSend(row: SendRow): Promise<boolean> {
  const db = serviceDb();
  if (!db) return false;
  const { error } = await db.from('marketing_sends').insert([{ ...row, status: 'sent' }]);
  if (error && error.code !== '23505') console.error('Send not claimed', row.flow, error.code);
  return !error;
}

async function updateSend(flow: FlowId, ref: string, values: Record<string, string>): Promise<void> {
  const { error } = (await serviceDb()?.from('marketing_sends').update(values).eq('flow', flow).eq('ref', ref)) ?? { error: null };
  if (error) console.error('Send log not updated', flow, ref, error.code);
}
export const markSendFailed = (flow: FlowId, ref: string) => updateSend(flow, ref, { status: 'failed' });
export const markSendProvider = (flow: FlowId, ref: string, providerId: string) => updateSend(flow, ref, { provider_id: providerId });

/**
 * One delivery event from Resend, only for a mail in our own send log: the same
 * webhook also reports the order mails, and those are nobody's statistics. No
 * address is stored. A retried webhook (same svix id) is one row. False only on
 * a database error, so that Resend tries again.
 */
export async function recordEvent(e: { svixId: string; providerId: string; type: string; occurredAt: string }): Promise<boolean> {
  const db = serviceDb();
  if (!db) return false;
  const known = await db.from('marketing_sends').select('id').eq('provider_id', e.providerId).limit(1).maybeSingle();
  if (known.error) { console.error('Event not stored', known.error.code); return false; }
  if (!known.data) return true;
  const { error } = await db.from('marketing_events').upsert(
    [{ svix_id: e.svixId, provider_id: e.providerId, type: e.type, occurred_at: e.occurredAt }],
    { onConflict: 'svix_id', ignoreDuplicates: true }
  );
  if (error) console.error('Event not stored', error.code);
  return !error;
}
