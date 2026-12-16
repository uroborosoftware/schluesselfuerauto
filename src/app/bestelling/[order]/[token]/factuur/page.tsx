import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { orderTokenValid } from '@/lib/reviewToken';
import { reviewsDb } from '@/lib/reviews';
import { invoiceIdFor } from '@/lib/invoice';
import { splitInvoiceNotes } from '@/lib/company';
import { SITE_CONFIG } from '@/config/site.config';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { BASE } from '@/lib/base';

export const metadata: Metadata = { title: { absolute: `${t('inv.title')} | ${MARKET.brandName}` }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const MONEY = new Intl.NumberFormat(MARKET.inLanguage, { style: 'currency', currency: 'EUR' });
const DATE = new Intl.DateTimeFormat(MARKET.inLanguage, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Amsterdam' });
const de = MARKET.id === 'de';
const percent = (n: number) => `${String(n).replace('.', ',')}${de ? ' ' : ''}%`;
const PAID = ['paid', 'processing', 'shipped', 'delivered', 'refunded'];

/**
 * The factuur on screen, with the pdf to download (./pdf) — the same shape as the
 * office's own invoice in the CRM. Orders paid before invoicing existed get
 * theirs made here on first view.
 */
export default async function InvoicePage({ params }: { params: Promise<{ order: string; token: string }> }) {
  const { order: orderId, token } = await params;
  if (!orderTokenValid(orderId, token)) notFound();
  const db = reviewsDb();
  if (!db) notFound();
  const { data: o } = await db
    .from('orders')
    .select('*') // not by name: invoice_id and shipped_at may not exist yet
    .eq('id', orderId)
    .maybeSingle();
  if (!o || !PAID.includes(o.status)) notFound();

  // ponytail: two first views at once could make two invoices for a legacy order; new orders are invoiced at payment.
  const invoiceId = await invoiceIdFor(db, o);
  if (!invoiceId) notFound();
  const [{ data: inv }, { data: lines }] = await Promise.all([
    db.from('sales_invoices').select('*').eq('id', invoiceId).maybeSingle(),
    db.from('sales_invoice_lines').select('description, quantity, unit_price, vat_rate').eq('invoice_id', invoiceId).order('line_no'),
  ]);
  if (!inv || !lines?.length) notFound();
  const { kvk, notes } = splitInvoiceNotes(inv.notes);

  const th: React.CSSProperties = { textAlign: 'left', borderBottom: '2px solid #0f172a', padding: '.4rem 0', fontSize: '.85em', verticalAlign: 'bottom' };
  const td: React.CSSProperties = { padding: '.45rem 0', borderBottom: '1px solid #e5e7eb', verticalAlign: 'top' };
  const num: React.CSSProperties = { textAlign: 'right', whiteSpace: 'nowrap', paddingLeft: '.6rem' };
  const numHead: React.CSSProperties = { ...th, ...num, whiteSpace: 'normal' };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '2rem 1.25rem 4rem', color: '#0f172a', background: '#fff' }}>
      <style>{`@media print { nav, footer, header, .no-print { display: none !important } body { background: #fff } } @media (max-width: 560px) { .factuur-regels { font-size: .8rem } }`}</style>
      <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '.8rem 1.2rem', alignItems: 'center', margin: '0 0 1.5rem' }}>
        <a href={`${BASE}/${slug('bestelling')}/${o.id}/${token}/factuur/pdf`} style={{ background: 'var(--shop-accent)', color: '#fff', padding: '.7rem 1rem', borderRadius: 'var(--shop-radius)', fontWeight: 700, textDecoration: 'none' }}>{t('inv.download')}</a>
        <Link href={`/${slug('bestelling')}/${o.id}/${token}`} style={{ color: 'var(--shop-accent)' }}>← {t('inv.back')}</Link>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/logo.png`} alt={SITE_CONFIG.name} width={220} height={39} style={{ display: 'block', width: 220, height: 'auto', marginBottom: '1.25rem' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '0 0 .3rem' }}>{t('inv.title')}</h1>
          <p style={{ margin: 0 }}>{t('inv.number')}: <b>{inv.invoice_number}</b><br />{t('inv.date')}: {DATE.format(new Date(inv.issue_date))}{de || o.shipped_at ? <><br />{t('inv.delivery')}: {o.shipped_at ? DATE.format(new Date(o.shipped_at)) : t('inv.deliveryLater')}</> : null}<br />{t('withdraw.orderNumber')}: {o.order_number}</p>
        </div>
        <div style={{ fontSize: '.9rem' }}>
          <b style={{ fontSize: '1.15rem' }}>{inv.biller_name}</b><br />{inv.biller_street}<br />{inv.biller_postcode} {inv.biller_city}<br />
          {de ? <>{t('footer.netherlands')}<br /></> : null}{t('inv.kvk')} {inv.biller_kvk}{inv.biller_btw ? <><br />{t('inv.vatId')} {inv.biller_btw}</> : null}<br />{inv.biller_email}
        </div>
      </div>
      <p style={{ fontSize: '.9rem', margin: '0 0 1.5rem' }}><b>{t('inv.to')}</b><br />{inv.client_name}<br />{inv.client_street}<br />{inv.client_postcode} {inv.client_city}{kvk ? <><br />{t('inv.kvk')} {kvk}</> : null}{inv.client_btw ? <><br />{t('inv.vatId')} {inv.client_btw}</> : null}</p>
      <table className="factuur-regels" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
        <thead><tr><th style={th}>{t('inv.desc')}</th><th style={numHead}>{t('mail.qty')}</th><th style={numHead}>{t('inv.unit')}</th><th style={numHead}>{t('inv.vat')}</th><th style={numHead}>{t('inv.amount')}</th></tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}><td style={td}>{l.description}</td><td style={{ ...td, ...num }}>{Number(l.quantity)}</td><td style={{ ...td, ...num }}>{MONEY.format(Number(l.unit_price))}</td><td style={{ ...td, ...num }}>{percent(Number(l.vat_rate))}</td><td style={{ ...td, ...num }}>{MONEY.format(Number(l.quantity) * Number(l.unit_price))}</td></tr>
          ))}
        </tbody>
      </table>
      <table style={{ marginLeft: 'auto', borderCollapse: 'collapse', minWidth: 280 }}>
        <tbody>
          <tr><td style={{ padding: '.25rem 1rem .25rem 0' }}>{t('inv.subtotal')}</td><td style={num}>{MONEY.format(Number(inv.subtotal))}</td></tr>
          <tr><td style={{ padding: '.25rem 1rem .25rem 0' }}>{t('inv.vat')} {percent(Number(lines[0].vat_rate))}</td><td style={num}>{MONEY.format(Number(inv.vat_total))}</td></tr>
          <tr><td style={{ padding: '.4rem 1rem .25rem 0', fontWeight: 800, borderTop: '2px solid #0f172a' }}>{t('inv.total')}</td><td style={{ ...num, fontWeight: 800, borderTop: '2px solid #0f172a' }}>{MONEY.format(Number(inv.total))}</td></tr>
        </tbody>
      </table>
      <p style={{ marginTop: '1.5rem', fontSize: '.9rem' }}><b>{inv.paid_at ? `${t('inv.paidOn')} ${DATE.format(new Date(inv.paid_at))}` : t('inv.paid')}</b>. {t('inv.nothingDue')}</p>
      <p style={{ fontSize: '.8rem', color: '#64748b' }}>{notes}</p>
    </div>
  );
}
