'use server';

import { headers } from 'next/headers';
import { proofIp } from '@/lib/marketing/consent';
import { confirmConsent, type ConfirmResult } from '@/lib/marketing/doubleOptIn';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

/**
 * The only place where a request becomes consent: a POST, after a press of the
 * button. Rendering the page never does it, because mail scanners open links.
 */
export async function confirmAction(_prev: ConfirmResult | null, form: FormData): Promise<ConfirmResult> {
  const h = await headers();
  if (!(await rateLimit(`confirm:${getClientIp(new Request('http://x', { headers: h }))}`, 30, 3600)).ok) return { ok: false, reason: 'error' };
  try {
    return await confirmConsent(String(form.get('ref') ?? '').slice(0, 80), String(form.get('token') ?? '').slice(0, 64), proofIp(h));
  } catch (e) {
    console.error('Confirmation failed', e);
    return { ok: false, reason: 'error' };
  }
}
