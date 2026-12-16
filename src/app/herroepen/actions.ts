'use server';

import { headers } from 'next/headers';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { sendMail } from '@/lib/email';
import { renderEmail } from '@/lib/mailHtml';
import { reviewsDb } from '@/lib/reviews';
import { rateLimit } from '@/lib/rateLimit';
import { fields, type WithdrawalValues } from './fields';

export type WithdrawalState =
  | { status: 'initial' }
  | { status: 'invalid' | 'limited' | 'failed'; values: WithdrawalValues }
  | { status: 'received'; receipt: string; emailed: boolean; values: WithdrawalValues };

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Puts the declaration on the order as well, so the order page and the office
 * see it. Only when number and e-mail belong together, and best effort: the
 * office has the mail already, and the columns come with supabase/0085.
 */
async function markOrder(values: WithdrawalValues, receivedAt: Date) {
  try {
    const db = reviewsDb();
    if (!db) return;
    const { data } = await db.from('orders').select('*').eq('order_number', values.orderNumber.toUpperCase().replace(/\s+/g, '')).maybeSingle();
    if (!data || !('return_requested_at' in data) || data.email.toLowerCase() !== values.email.toLowerCase()) return;
    // The first declaration sets the clock; a repeat only adds to the note.
    const note = [data.return_reason, `${receivedAt.toISOString()} herroeping via site: ${values.items || 'hele bestelling'}${values.note ? ` — ${values.note}` : ''}`].filter(Boolean).join('\n');
    const { error } = await db.from('orders').update({ return_requested_at: data.return_requested_at ?? receivedAt.toISOString(), return_reason: note.slice(0, 4000) }).eq('id', data.id);
    if (error) console.error('Withdrawal update failed', values.orderNumber, error);
  } catch (error) {
    console.error('Withdrawal update failed', values.orderNumber, error);
  }
}

export async function submitWithdrawal(_previous: WithdrawalState, form: FormData): Promise<WithdrawalState> {
  const receivedAt = new Date();
  const values = Object.fromEntries(fields.map(({ name }) => {
    const value = form.get(name);
    return [name, typeof value === 'string' ? value.trim() : ''];
  })) as WithdrawalValues;

  const invalid = fields.some(({ name, required, maxLength }) =>
    (required && !values[name]) || values[name].length > maxLength || form.get(name) instanceof File
  );
  if (invalid || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(values.email)
    || (values.orderDate && !validDate(values.orderDate))) {
    return { status: 'invalid', values };
  }

  const h = await headers();
  const ip = h.get('cf-connecting-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!(await rateLimit(`withdraw:${ip}`, 5, 3600)).ok) return { status: 'limited', values };

  const de = MARKET.id === 'de';
  const locale = de ? 'de-DE' : 'nl-NL';
  const timeZone = 'Europe/Berlin';
  const date = receivedAt.toLocaleDateString(locale, { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = receivedAt.toLocaleTimeString(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const receipt = de
    ? `Wir haben Ihren Widerruf am ${date} um ${time} Uhr erhalten.`
    : `Wij hebben uw herroeping op ${date} om ${time} uur ontvangen.`;

  const details = fields.map(({ name, label }) =>
    `${t(label)}: ${values[name] || (name === 'items' ? t('withdraw.allItems') : '—')}`
  ).join('\n');
  const text = `${receipt}\n\n${details}`;
  const notified = await sendMail({
    to: SITE_CONFIG.mail.office,
    subject: t('withdraw.shopSubject'),
    text,
    replyTo: values.email,
  });
  if (!notified) return { status: 'failed', values };

  await markOrder(values, receivedAt);

  const { street, postal, city } = SITE_CONFIG.address;
  const address = `${SITE_CONFIG.fullName}\n${street}\n${postal} ${city}\n${t('footer.netherlands')}`;
  const emailed = await sendMail({
    to: values.email,
    subject: t('withdraw.receiptSubject'),
    text: `${text}\n\n${t('withdraw.returnInstructions')}\n\n${address}`,
    html: renderEmail({ title: t('withdraw.receiptSubject'), preheader: receipt, paragraphs: [receipt, details], note: `${t('withdraw.returnInstructions')}\n\n${address}` }),
  });

  return { status: 'received', receipt, emailed: Boolean(emailed), values };
}
