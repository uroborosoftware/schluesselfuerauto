'use server';

import { headers } from 'next/headers';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { sendMail } from '@/lib/email';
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
    to: SITE_CONFIG.email,
    subject: t('withdraw.shopSubject'),
    text,
    replyTo: values.email,
  });
  if (!notified) return { status: 'failed', values };

  const { street, postal, city } = SITE_CONFIG.address;
  const emailed = await sendMail({
    to: values.email,
    subject: t('withdraw.receiptSubject'),
    text: `${text}\n\n${t('withdraw.returnInstructions')}\n\n${SITE_CONFIG.fullName}\n${street}\n${postal} ${city}\n${t('footer.netherlands')}`,
  });

  return { status: 'received', receipt, emailed, values };
}