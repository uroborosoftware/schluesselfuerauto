import { NextResponse } from 'next/server';
import { t } from '@/i18n';
import { COUPON_CONSENT_VERSION, COUPON_SOURCE } from '@/lib/coupon';
import { couponCode, couponReady } from '@/lib/couponCode';
import { consentConfirmed, consentRequest, proofIp } from '@/lib/marketing/consent';
import { inboxLimitOk, sendConfirmMail, sendCouponCode } from '@/lib/marketing/doubleOptIn';
import { isSuppressed } from '@/lib/marketing/store';
import { normalEmail, type Ref } from '@/lib/marketing/unsubscribeToken';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { reviewsDb } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

// No quotes, brackets or commas: "X<someone@else.nl" would be a new address to the limiter and an old one to the mail server.
const EMAIL = /^[^\s@<>,;:"'()[\]\\]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
const tooMany = () => fail(429, t('api.tooMany'));

/**
 * "5 € Rabatt": stores the request and mails the confirmation link. The code
 * follows only after the click (src/lib/marketing/doubleOptIn.ts); an address
 * that was confirmed before gets its code again straight away.
 *
 * Nothing about the address is in the answer: it is the same for a known, an
 * unknown and an unsubscribed one, so nobody can use this to find out who our
 * customers are. The code is never in it either.
 */
export async function POST(request: Request) {
  const sorry = t('coupon.failed');
  if (!couponReady()) { console.error('Coupon not issued: switched off, or secrets, mail, database or rate limiter not configured'); return fail(503, sorry); }
  if (!(await rateLimit(`korting:${getClientIp(request)}`, 5, 3600)).ok) return tooMany();

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail(400, t('api.badRequest'));
  if (typeof body.company === 'string' && body.company.trim()) return NextResponse.json({ ok: true }); // honeypot

  const email = normalEmail(typeof body.email === 'string' ? body.email.slice(0, 160) : '');
  if (!EMAIL.test(email)) return fail(400, t('api.email'));
  // Somebody else's inbox must not be filled from here, whatever the address the requests come from.
  if (!(await inboxLimitOk(email))) return tooMany();

  const code = couponCode(email);
  const db = reviewsDb();
  if (!code || !db) return fail(503, sorry);

  // Somebody who said "no more mail" does not get one because a stranger types the address.
  const off = await isSuppressed(email);
  if (off === null) return fail(503, sorry);
  if (off) return NextResponse.json({ ok: true });

  const known = await db.from('leads').select('*').eq('source', COUPON_SOURCE).eq('email', email).limit(1).maybeSingle();
  // Permission that was confirmed earlier keeps its own dates and addresses: that is the proof.
  const confirmed = consentConfirmed(known.data);
  const wanted = consentRequest(COUPON_CONSENT_VERSION, proofIp(request.headers));
  const stored = confirmed ? { data: known.data, error: null } : known.data
    ? await db.from('leads').update(wanted).eq('id', known.data.id).select('id').single()
    // 'contacted': there is nobody to call back.
    : await db.from('leads').insert([{ brand: 'Webshop', service: 'Kortingscode', email, source: COUPON_SOURCE, status: 'contacted', ...wanted }]).select('id').single();
  if (known.error || stored.error || !stored.data) {
    console.error('Coupon request not stored (has supabase/0086_marketing.sql run?)', known.error?.code ?? stored.error?.code);
    return fail(503, sorry);
  }

  const ref: Ref = { kind: 'l', id: stored.data.id };
  const mailed = confirmed ? await sendCouponCode(ref, email, code) : await sendConfirmMail(ref, email);
  return mailed ? NextResponse.json({ ok: true }) : fail(503, sorry);
}
