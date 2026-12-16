import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { reviewsDb } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

/**
 * To be called DAILY by a scheduler: applies the retention promises from the privacy
 * policy — 2 years for customer data, 7 for invoices, 90 days for chats — by calling
 * the database functions in supabase/0085_de_sync.sql and supabase/0087_chat.sql.
 * The two are independent: one failing does not stop the other. An individual erasure request is
 * the same function with an address, run by the office in the SQL editor.
 * Auth: "Authorization: Bearer <CRON_SECRET>". Without that secret it is closed.
 */
const authorised = (request: Request) => {
  const secret = process.env.CRON_SECRET ?? '';
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  return secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
};

const MISSING = /does not exist|could not find the function/i;

export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const db = reviewsDb();
  if (!db) return NextResponse.json({ error: 'database not configured' }, { status: 503 });
  const [customers, chats] = await Promise.all([db.rpc('anonymise_customer_data'), db.rpc('delete_old_chats')]);

  // No function yet means no chat table yet, so nothing to delete: null, not an error.
  const chatsMissing = Boolean(chats.error && MISSING.test(chats.error.message));
  const chats_deleted: number | null = chats.error ? null : (chats.data as number);
  const problems: string[] = [];
  if (customers.error) problems.push(MISSING.test(customers.error.message) ? 'run supabase/0085_de_sync.sql' : customers.error.message);
  if (chats.error && !chatsMissing) problems.push(`chats: ${chats.error.message}`);
  if (problems.length) {
    console.error('Retention run failed', problems.join('; '));
    return NextResponse.json({ error: problems.join('; '), chats_deleted }, { status: 500 });
  }
  const row = (Array.isArray(customers.data) ? customers.data[0] : customers.data) ?? { orders_done: 0, leads_done: 0, invoices_done: 0 };
  const result = { ...row, chats_deleted };
  console.log('Retention run', JSON.stringify(result));
  return NextResponse.json(result);
}
