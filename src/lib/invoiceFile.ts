import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/config/site.config';
import { invoiceIdFor } from '@/lib/invoice';
import { t } from '@/i18n';
import { splitInvoiceNotes } from '@/lib/company';
import { invoicePdf } from '@/lib/invoicePdf';

const PAID = ['paid', 'processing', 'shipped', 'delivered', 'refunded'];

/**
 * The invoice of one paid order as a pdf, or null when there is none to give.
 * Orders paid before invoicing existed get theirs made here, as on the factuur
 * page. The caller has already checked that the visitor may see this order.
 */
export async function invoiceFile(db: SupabaseClient, orderId: string): Promise<{ filename: string; pdf: Buffer } | null> {
  const { data: o } = await db
    .from('orders')
    .select('*') // not by name: invoice_id and shipped_at may not exist yet
    .eq('id', orderId)
    .maybeSingle();
  if (!o || !PAID.includes(o.status)) return null;

  const invoiceId = await invoiceIdFor(db, o);
  if (!invoiceId) return null;
  const [{ data: inv }, { data: lines, error }] = await Promise.all([
    db.from('sales_invoices').select('*').eq('id', invoiceId).maybeSingle(),
    db.from('sales_invoice_lines').select('description, quantity, unit_price, vat_rate').eq('invoice_id', invoiceId).order('line_no'),
  ]);
  // An invoice without its lines is not an invoice: better no file than a wrong one.
  if (!inv || error || !lines?.length) return null;

  const { kvk, notes } = splitInvoiceNotes(inv.notes);
  const pdf = invoicePdf({
    invoiceNumber: inv.invoice_number,
    issueDate: inv.issue_date,
    orderNumber: o.order_number,
    deliveryDate: o.shipped_at ?? null,
    biller: {
      name: inv.biller_name, website: new URL(SITE_CONFIG.domain).host,
      street: inv.biller_street, postcode: inv.biller_postcode, city: inv.biller_city,
      kvk: inv.biller_kvk, btw: inv.biller_btw, email: inv.biller_email, phone: inv.biller_phone,
    },
    client: { name: inv.client_name, street: inv.client_street, postcode: inv.client_postcode, city: inv.client_city, kvk, btw: inv.client_btw ?? null },
    lines: lines.map((l) => ({ description: l.description, quantity: Number(l.quantity), unitPrice: Number(l.unit_price), vatRate: Number(l.vat_rate) })),
    subtotal: Number(inv.subtotal), vat: Number(inv.vat_total), total: Number(inv.total),
    paidAt: inv.paid_at, notes,
  });
  return { filename: `${t('inv.title')}-${String(inv.invoice_number).replace(/[^\w-]/g, '-')}.pdf`, pdf };
}
