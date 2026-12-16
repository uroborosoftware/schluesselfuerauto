import { NextResponse } from 'next/server';
import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { unsubscribe } from '@/lib/marketing/store';

export const dynamic = 'force-dynamic';

/**
 * RFC 8058 one-click unsubscribe: the address in the List-Unsubscribe header
 * of every marketing mail. Gmail, Yahoo and Apple Mail show their own
 * "Afmelden" button and POST here ("List-Unsubscribe=One-Click"). Same check as
 * the page: the signature must match the address on the order or lead.
 */
export async function POST(request: Request, ctx: { params: Promise<{ ref: string; token: string }> }) {
  const limit = await rateLimit(`unsubscribe:${getClientIp(request)}`, 30, 3600);
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });
  const { ref, token } = await ctx.params;
  try {
    const r = await unsubscribe(ref, token);
    return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : 400 });
  } catch (e) {
    console.error('One-click unsubscribe failed', e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

/** Someone who opens the header address in a browser lands on the normal page. */
export async function GET(_request: Request, ctx: { params: Promise<{ ref: string; token: string }> }) {
  const { ref, token } = await ctx.params;
  return NextResponse.redirect(`${SITE_CONFIG.domain}/${slug('afmelden')}/${encodeURIComponent(ref)}/${encodeURIComponent(token)}`, 303);
}
