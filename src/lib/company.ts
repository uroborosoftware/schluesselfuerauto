import { t } from '@/i18n';
import type { ShipCountry } from '@/lib/money';

/**
 * Ordering as a company: name, KvK number (Belgium: ondernemingsnummer),
 * btw number and the buyer's own reference. Germany has no number every
 * business must have, so there it is the name, an optional USt-IdNr (kept in
 * `btw`) and the reference; `kvk` stays empty.
 *
 * Kept as one line in the order's internal_note, which the office already sees
 * in the CRM and which the retention job already clears, so no column was
 * needed. The invoice has its own client_btw; the KvK number and the reference
 * go into its notes.
 */
export interface Company { name: string; kvk: string; btw: string | null; reference: string | null }

const text = (v: unknown, max: number) =>
  // "|" separates the parts of the note and a line break would start a new one.
  typeof v === 'string' ? v.replace(/[|\p{C}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim() : '';
const bare = (v: unknown) => text(v, 40).replace(/[\s.-]/g, '').toUpperCase();

const KVK: Partial<Record<ShipCountry, RegExp>> = { NL: /^\d{8}$/, BE: /^[01]\d{9}$/ };
const BTW = /^(NL\d{9}B\d{2}|BE[01]\d{9})$/;
const BTW_DE = /^DE\d{9}$/;

/** null: a private order. A string: what the customer has to correct. */
export function parseCompany(v: unknown, country: ShipCountry): Company | string | null {
  if (!v || typeof v !== 'object') return null;
  const b = v as Record<string, unknown>;
  const name = text(b.name, 120);
  if (!name) return t('company.err.name');
  const pattern = KVK[country];
  const kvk = pattern ? bare(b.kvk).replace(/^BE/, '') : '';
  if (pattern && !pattern.test(kvk)) return t(country === 'BE' ? 'company.err.kvkBe' : 'company.err.kvk');
  const btw = bare(b.btw);
  if (btw && !(country === 'DE' ? BTW_DE : BTW).test(btw)) return t('company.err.vat');
  return { name, kvk, btw: btw || null, reference: text(b.reference, 60) || null };
}

/** For the office, and read back by readCompany: these words stay Dutch in every market. */
export const companyNote = (c: Company) =>
  [`Zakelijk: ${c.name}`, c.kvk && `KvK ${c.kvk}`, c.btw && `Btw ${c.btw}`, c.reference && `Referentie ${c.reference}`].filter(Boolean).join(' | ');

export function readCompany(note: string | null | undefined): Company | null {
  const line = note?.split('\n').find((l) => l.startsWith('Zakelijk: '));
  if (!line) return null;
  const [name, ...rest] = line.slice('Zakelijk: '.length).split(' | ');
  const part = (key: string) => rest.find((p) => p.startsWith(`${key} `))?.slice(key.length + 1).trim() || null;
  return { name: name.trim(), kvk: part('KvK') ?? '', btw: part('Btw'), reference: part('Referentie') };
}

const INVOICE_KVK = /^KvK klant: (\d{8,10})\. /;
export const invoiceNote = (c: Company) => `${c.kvk ? `KvK klant: ${c.kvk}. ` : ''}${c.reference ? `${t('company.reference')} ${c.reference}. ` : ''}`;
/** The KvK number belongs with the customer's address on the invoice, not in the small print. */
export function splitInvoiceNotes(notes: string | null): { kvk: string | null; notes: string | null } {
  const m = notes?.match(INVOICE_KVK);
  return { kvk: m?.[1] ?? null, notes: m ? notes!.slice(m[0].length) : notes };
}
