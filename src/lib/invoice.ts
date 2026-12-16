import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/config/site.config';
import { VAT_RATE } from '@/lib/money';
import { invoiceNote, readCompany } from '@/lib/company';
import { SERVICE_LABEL, type ServiceOption } from '@/lib/services';
import { t } from '@/i18n';

/**
 * The factuur for a paid webshop order.
 *
 * Written into the CRM's sales_invoices (migration 0032 there), so the shop
 * and the office share one invoice numbering and one Facturen list. Prices in
 * the shop are incl. btw; the invoice table stores unit prices excl. btw, as
 * the office's own invoices do. The header totals are the truth: subtotal is
 * the sum of the lines, vat is whatever remains up to the amount actually
 * paid, so the invoice always ends on the exact amount Mollie collected.
 */

export interface InvoiceItem {
  title: string;
  quantity: number;
  lineTotal: number;
  unitPrice?: number;
  surcharge?: number;
  /** Taken off the second key, incl. btw (src/lib/services.ts secondKeyDiscount). */
  discount?: number;
  /** Discount code, incl. btw, already taken off lineTotal (src/lib/coupon.ts). */
  coupon?: number;
  service?: ServiceOption;
}

export interface InvoiceLine { description: string; quantity: number; unit_price: number; vat_rate: number }

const round = (n: number) => Math.round(n * 100) / 100;
/** incl. → excl. btw, two decimals. */
export const exVat = (inc: number) => round(inc / (1 + VAT_RATE));

export function invoiceLines(items: InvoiceItem[], shipping: number): InvoiceLine[] {
  const lines: InvoiceLine[] = [];
  for (const i of items) {
    const qty = Math.max(1, i.quantity);
    const surcharge = i.surcharge ?? 0;
    // Legacy rows carry only lineTotal: the product price is what is left after the service.
    const unitInc = i.unitPrice ?? (i.lineTotal - surcharge) / qty;
    // The discounted keys get a line of their own with their real price: a negative line would be a credit in the office's books.
    const cheaper = i.discount ? Math.floor(qty / 2) : 0;
    const full = qty - cheaper;
    if (i.coupon && unitInc > i.coupon) {
      // The code comes off one piece, which then gets its own line for the same reason.
      if (full > 1) lines.push({ description: i.title, quantity: full - 1, unit_price: exVat(unitInc), vat_rate: VAT_RATE * 100 });
      lines.push({ description: `${i.title} (${t('inv.withCoupon')})`, quantity: 1, unit_price: exVat(unitInc - i.coupon), vat_rate: VAT_RATE * 100 });
    } else if (i.coupon) {
      // Many pieces that each cost less than the code: one line for all of them.
      lines.push({ description: `${full}× ${i.title} (${t('inv.withCoupon')})`, quantity: 1, unit_price: exVat(unitInc * full - i.coupon), vat_rate: VAT_RATE * 100 });
    } else {
      lines.push({ description: i.title, quantity: full, unit_price: exVat(unitInc), vat_rate: VAT_RATE * 100 });
    }
    if (cheaper) {
      lines.push({ description: `${i.title} (${t('inv.secondKey')})`, quantity: cheaper, unit_price: exVat(unitInc - i.discount! / cheaper), vat_rate: VAT_RATE * 100 });
    }
    if (surcharge > 0 && i.service && i.service !== 'product_only') {
      lines.push({ description: `${SERVICE_LABEL[i.service]} — ${i.title}`, quantity: 1, unit_price: exVat(surcharge), vat_rate: VAT_RATE * 100 });
    }
  }
  if (shipping > 0) lines.push({ description: t('inv.shipping'), quantity: 1, unit_price: exVat(shipping), vat_rate: VAT_RATE * 100 });
  return lines;
}

export function invoiceTotals(lines: InvoiceLine[], totalInc: number) {
  const subtotal = round(lines.reduce((s, l) => s + l.quantity * l.unit_price, 0));
  return { subtotal, vat_total: round(totalInc - subtotal), total: round(totalInc) };
}

export interface InvoiceOrder {
  id: string;
  order_number: string;
  name: string;
  email: string;
  phone?: string | null;
  street: string;
  postcode: string;
  city: string;
  items: InvoiceItem[];
  total_inc: number;
  shipping_cost: number;
  /** Holds the company details of a business order (src/lib/company.ts). */
  internal_note?: string | null;
  mollie_payment_id?: string | null;
  paid_at?: string | null;
}

/**
 * Create the invoice for one paid order and link it. Best effort: an order
 * that is paid is paid, and a missing invoice is something the office can make
 * by hand in the CRM; it must never make Mollie retry or block the mail.
 * Returns null when nothing was created.
 */
export async function createInvoice(
  supabase: SupabaseClient,
  order: InvoiceOrder
): Promise<{ id: string; invoice_number: string } | null> {
  const lines = invoiceLines(order.items, Number(order.shipping_cost));
  const totals = invoiceTotals(lines, Number(order.total_inc));
  const company = readCompany(order.internal_note);
  const paidAt = order.paid_at ?? new Date().toISOString();

  const { data: invoice, error } = await supabase
    .from('sales_invoices')
    .insert({
      biller_name: SITE_CONFIG.fullName,
      biller_street: SITE_CONFIG.address.street,
      biller_postcode: SITE_CONFIG.address.postal,
      biller_city: SITE_CONFIG.address.city,
      biller_email: SITE_CONFIG.mail.orders,
      biller_phone: SITE_CONFIG.phone,
      biller_kvk: SITE_CONFIG.kvk,
      biller_btw: SITE_CONFIG.btw || null,
      client_name: company?.name ?? order.name,
      ...(company?.btw ? { client_btw: company.btw } : {}),
      client_street: order.street,
      client_postcode: order.postcode,
      client_city: order.city,
      client_email: order.email,
      client_phone: order.phone ?? null,
      notes: `${company ? invoiceNote(company) : ''}${t('inv.order')} ${order.order_number}. ${t('inv.paidVia')}${order.mollie_payment_id ? ` (${order.mollie_payment_id})` : ''}.`,
      ...totals,
      status: 'betaald',
      paid_at: paidAt,
    })
    .select('id, invoice_number')
    .single();
  if (error || !invoice) {
    console.error('Invoice insert failed', order.order_number, error);
    return null;
  }

  const { error: lineError } = await supabase
    .from('sales_invoice_lines')
    .insert(lines.map((l, line_no) => ({ invoice_id: invoice.id, line_no, ...l })));
  if (lineError) console.error('Invoice lines insert failed', invoice.invoice_number, lineError);

  const { error: linkError } = await supabase.from('orders').update({ invoice_id: invoice.id }).eq('id', order.id);
  if (linkError) console.error('Could not link invoice to order', order.order_number, linkError);

  return invoice;
}

/**
 * The id of the order's invoice, made now for an order paid before invoicing
 * existed. Null when there is none to give. `order` is a full orders row: when
 * it has no invoice_id column (supabase/0085_de_sync.sql not run yet) nothing
 * is made, because it could not be linked and every view would add another.
 */
export async function invoiceIdFor(supabase: SupabaseClient, order: InvoiceOrder & { invoice_id?: string | null }): Promise<string | null> {
  if (order.invoice_id) return order.invoice_id;
  if (!('invoice_id' in order)) return null;
  return (await createInvoice(supabase, { ...order, items: Array.isArray(order.items) ? order.items : [] }))?.id ?? null;
}
