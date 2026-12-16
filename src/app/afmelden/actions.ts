'use server';

import { headers } from 'next/headers';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { maskEmail, unsubscribe } from '@/lib/marketing/store';

export type UnsubscribeState = { ok: true; email: string; stored: boolean } | { ok: false } | null;

/**
 * Carried out as a POST (a server action), never during the page render: a
 * mail scanner that only fetches the link does not unsubscribe anybody, and
 * Next.js forbids mutations as a side effect of rendering.
 */
export async function unsubscribeAction(_prev: UnsubscribeState, form: FormData): Promise<UnsubscribeState> {
  const ref = String(form.get('ref') ?? '').slice(0, 80);
  const token = String(form.get('token') ?? '').slice(0, 64);
  const ip = getClientIp(new Request('http://x', { headers: await headers() }));
  const limit = await rateLimit(`unsubscribe:${ip}`, 30, 3600);
  if (!limit.ok) return { ok: false };
  try {
    const r = await unsubscribe(ref, token);
    return r.ok ? { ok: true, email: maskEmail(r.email), stored: r.stored } : { ok: false };
  } catch (e) {
    console.error('Unsubscribe failed', e);
    return { ok: false };
  }
}
