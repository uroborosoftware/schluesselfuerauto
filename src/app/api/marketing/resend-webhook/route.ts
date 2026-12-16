import { NextResponse } from 'next/server';
import { recordEvent, suppress } from '@/lib/marketing/store';
import { marketingEventFromPayload, suppressionFromEvent, svixVerify } from '@/lib/marketing/svix';

export const dynamic = 'force-dynamic';

/**
 * Resend → shop. A hard bounce or a spam complaint, also on an order mail, puts
 * the address on the suppression list, so no flow ever selects it again. For
 * our own marketing mails the delivery is logged as well (recordEvent).
 *
 * Set up in the Resend dashboard → Webhooks → this URL, with the events
 * email.delivered, email.delivery_delayed, email.bounced and email.complained;
 * the signing secret goes into RESEND_WEBHOOK_SECRET. Without it every call is
 * refused. Leave open and click tracking off: nothing here stores it.
 */
export async function POST(request: Request) {
  const body = await request.text();
  const id = request.headers.get('svix-id');
  const signature = { id, timestamp: request.headers.get('svix-timestamp'), signature: request.headers.get('svix-signature') };
  if (!id || !svixVerify(process.env.RESEND_WEBHOOK_SECRET ?? '', signature, body)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let event: unknown;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  const s = suppressionFromEvent(event);
  const suppressed = s ? await suppress(s.email, s.reason, 'resend') : true;
  const tracked = marketingEventFromPayload(event);
  const recorded = tracked ? await recordEvent({ ...tracked, svixId: id }) : true;
  // 500 makes Resend try again later, e.g. while a table does not exist yet.
  return NextResponse.json({ ok: suppressed && recorded }, { status: suppressed && recorded ? 200 : 500 });
}
