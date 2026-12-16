import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { getProductBySlug } from '@/lib/catalog';
import { couponCode } from '@/lib/couponCode';
import { sendMail } from '@/lib/email';
import { consentConfirmed } from '@/lib/marketing/consent';
import { TIMING } from '@/lib/marketing/flows';
import { runMarketing } from '@/lib/marketing/runner';
import { claimSend, loadSnapshot, markSendFailed, markSendProvider, maskEmail } from '@/lib/marketing/store';
import { unsubscribeSecret } from '@/lib/marketing/unsubscribeToken';
import { paymentState } from '@/lib/molliePayment';
import { orderUrl, reviewToken } from '@/lib/reviewToken';

export const dynamic = 'force-dynamic';

/**
 * Daily run of the marketing flows, called by the cron in custom-worker.mjs.
 * Sends nothing until the owner sets two variables: MARKETING_MAIL_ENABLED=true
 * and MARKETING_FLOWS=<names>. Until then it reads nothing either.
 *
 * Auth: "Authorization: Bearer <CRON_SECRET>". ?dry=1 plans without sending,
 * also with the switches off. Addresses in the answer are masked.
 */
const authorised = (request: Request) => {
  const secret = process.env.CRON_SECRET ?? '';
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  return secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
};

/** The snapshot plus the two things that are not in the database: photos for the HTML part, and what Mollie says about an unpaid order. */
async function snapshot() {
  const s = await loadSnapshot();
  const oldest = s.now.getTime() - (TIMING.window.abandoned_checkout + 1) * 86400000;
  for (const o of s.orders) {
    if (!consentConfirmed(o)) continue;
    if (Array.isArray(o.items)) for (const l of o.items) if (l.slug && !l.image) l.image = getProductBySlug(l.slug, true)?.image ?? null;
    if (o.status === 'pending' && Date.parse(o.created_at) > oldest) o.payment = await paymentState(o.mollie_payment_id);
  }
  return s;
}

export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const dryRun = new URL(request.url).searchParams.get('dry') === '1';
  try {
    const result = await runMarketing(
      {
        env: process.env,
        loadSnapshot: snapshot,
        planOptions: {
          categoryOf: (s) => getProductBySlug(s, true)?.category ?? null,
          linkSecret: unsubscribeSecret(),
          couponCode,
          resumeUrl: (id) => { const u = orderUrl(id, SITE_CONFIG.domain); return u ? `${u}/${slug('hervatten')}` : null; },
          reviewUrl: (id) => { const token = reviewToken(id); return token ? `${SITE_CONFIG.domain}/review/${id}/${token}` : null; },
        },
        send: (mail, headers) => sendMail({ to: mail.to, subject: mail.subject, text: mail.text, html: mail.html, headers }),
        claim: claimSend,
        markFailed: markSendFailed,
        markSent: markSendProvider,
      },
      { dryRun }
    );
    console.log('Marketing run', JSON.stringify({ dryRun, enabled: result.enabled, sent: result.sent, failed: result.failed }));
    return NextResponse.json({
      enabled: result.enabled,
      dryRun,
      sent: result.sent,
      failed: result.failed,
      decisions: result.decisions
        .filter((d) => d.status !== 'later')
        .map((d) => ({ flow: d.flow, ref: d.ref, email: maskEmail(d.email), status: d.status, reason: d.reason })),
    });
  } catch (e) {
    console.error('Marketing run failed', e);
    return NextResponse.json({ error: 'run failed', detail: (e as Error).message }, { status: 500 });
  }
}
