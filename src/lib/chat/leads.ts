import { createClient } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/config/site.config';
import { sendMail } from '@/lib/email';
import { cleanText } from './guards';
import { redact, toE164 } from './store';

/*
 * A call-back request from the chat. It goes where the German shop's price
 * requests go (app/offerte/actions.ts): a row in the leads table and a mail to
 * the office. The Dutch shop posts this to /api/leads on its main site, which
 * Germany does not have.
 *
 * Everything in the body comes from the browser, the car and the problem
 * included, so every field is checked and cut here.
 */
export interface ChatLead {
  name: string;
  /** International form, +49… */
  phone: string;
  postcode: string | null;
  brand: string | null;
  model: string | null;
  year: string | null;
  problem: string;
  /** What the customer added in their own words. */
  note: string | null;
}

const field = (o: Record<string, unknown>, key: string, max: number) =>
  typeof o[key] === 'string' ? cleanText(o[key]).replace(/\s+/g, ' ').slice(0, max) : '';

/** Null when there is no number to call back. */
export function parseChatLead(body: unknown): ChatLead | null {
  if (!body || typeof body !== 'object') return null;
  const o = body as Record<string, unknown>;
  const phone = toE164(o.phone);
  if (!phone) return null;
  const postcode = field(o, 'postcode', 5);
  const year = field(o, 'year', 4);
  return {
    name: field(o, 'name', 80),
    phone,
    postcode: /^\d{5}$/.test(postcode) ? postcode : null,
    brand: field(o, 'brand', 40) || null,
    model: field(o, 'model', 60) || null,
    year: /^(?:19|20)\d{2}$/.test(year) ? year : null,
    problem: field(o, 'problem', 120) || 'Rückruf',
    note: redact(field(o, 'note', 500)) || null,
  };
}

/** Only columns the table had before 0085_de_sync.sql, where brand, service and name may not be empty. */
export const leadRow = (lead: ChatLead) => ({
  brand: lead.brand ?? 'Unbekannt',
  model: lead.model,
  service: `Rückruf: ${lead.problem}`,
  postcode: lead.postcode,
  name: lead.name || 'Ohne Namen',
  phone: lead.phone,
  scenario: [lead.year && `Baujahr ${lead.year}`, lead.note].filter(Boolean).join(' — ') || null,
  source: 'webchat',
});

export function leadMail(lead: ChatLead): { subject: string; text: string } {
  const car = [lead.brand, lead.model, lead.year].filter(Boolean).join(' ');
  return {
    subject: `Rückruf gewünscht: ${car || lead.problem}`,
    text: `Rückrufwunsch aus dem Chat

Telefon: ${lead.phone}
Name: ${lead.name || '—'}
Postleitzahl: ${lead.postcode || '—'}
Auto: ${car || '—'}
Anliegen: ${lead.problem}${lead.note ? `\nNachricht: ${lead.note}` : ''}`,
  };
}

/** True when the office has it, in the database or in the inbox. */
export async function saveChatLead(lead: ChatLead): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.storage_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.storage_SUPABASE_SERVICE_ROLE_KEY;
  let saved = false;
  if (url && key) {
    const { error } = await createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }).from('leads').insert([leadRow(lead)]);
    if (error) console.error('chat lead: saving failed:', error.message);
    saved = !error;
  }
  const mailed = await sendMail({ to: SITE_CONFIG.mail.leads, ...leadMail(lead) });
  return saved || Boolean(mailed);
}
