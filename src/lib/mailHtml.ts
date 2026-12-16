import { SITE_CONFIG } from '@/config/site.config';
import { withBase } from '@/lib/base';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';

/**
 * One branded HTML layout for every mail the shop sends: the same header,
 * type, button and footer whether it is an order confirmation or a reminder.
 * Table-based and fully inline-styled, because mail clients ignore most CSS;
 * 600 px wide; the plain-text part stays the source of truth for the words,
 * this is only how they look. Pure module (no server-only) so the check
 * scripts can render it.
 */

export interface EmailItem { title: string; qty: number; price: string; meta?: string | null; image?: string | null }
export interface EmailSpec {
  /** First line in the inbox preview, after the subject. */
  preheader?: string;
  title: string;
  greeting?: string;
  paragraphs?: string[];
  items?: EmailItem[];
  totals?: [string, string, boolean?][];
  cta?: { label: string; url: string };
  /** utm_campaign for the button, so GA4 can attribute a sale to the mail that caused it. Only on links to our own site. */
  campaign?: string;
  /** A boxed note under the button: what happens next, an address to post to. */
  note?: string;
  after?: string[];
  /** Statutory text in full (Widerrufsbelehrung and form), smaller, under everything else. */
  legal?: { h: string; p: string[] }[];
  /** Why this person gets it + the one-click link; marketing mail only. */
  reason?: string;
  unsubscribeUrl?: string;
}

const ACCENT = '#c2410c';
const INK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e5e7eb';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Escaped text with line breaks kept and bare URLs made clickable. */
const rich = (s: string) =>
  escapeHtml(s)
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:)])/g, (u) => `<a href="${u}" style="color:${ACCENT};text-decoration:underline">${u}</a>`)
    .replace(/\n/g, '<br>');

const p = (s: string, extra = '') => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${INK};${extra}">${rich(s)}</p>`;

/** "Uw factuur downloaden (pdf): https://…" becomes one link on its words: nobody trusts 120 characters of address. Null for any other line. */
const linkLine = (s: string): string | null => {
  const m = /^([^\n]+): (https?:\/\/\S+)$/.exec(s);
  return m && `<p style="margin:0 0 14px;font-size:15px;line-height:1.6"><a href="${escapeHtml(m[2])}" style="color:${ACCENT};font-weight:600;text-decoration:underline">${escapeHtml(m[1])}</a></p>`;
};

function button(label: string, url: string) {
  const u = escapeHtml(url);
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 22px"><tr><td bgcolor="${ACCENT}" style="border-radius:4px">
  <a href="${u}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:4px">${escapeHtml(label)}</a>
</td></tr></table>`;
}

/** Photos carry the shop's base path already (or not, depending on who looked them up): origin + withBase is right either way. */
const absolute = (u: string, base: string) => {
  if (/^https?:/.test(u)) return u;
  let origin = base; try { origin = new URL(base).origin; } catch {}
  return `${origin}${withBase(u)}`;
};

function itemsTable(items: EmailItem[], base: string) {
  const rows = items.map((i) => {
    const img = i.image ? `<img src="${escapeHtml(absolute(i.image, base))}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;object-fit:contain;border:1px solid ${LINE};border-radius:4px;background:#fff">` : `<div style="width:64px;height:64px;border:1px solid ${LINE};border-radius:4px;background:#f8fafc"></div>`;
    return `<tr>
  <td style="padding:12px 0;border-bottom:1px solid ${LINE};width:76px;vertical-align:top">${img}</td>
  <td style="padding:12px 8px;border-bottom:1px solid ${LINE};vertical-align:top;font-size:14px;line-height:1.45;color:${INK}">${escapeHtml(i.title)}${i.meta ? `<br><span style="color:${MUTED};font-size:13px">${escapeHtml(i.meta)}</span>` : ''}<br><span style="color:${MUTED};font-size:13px">${t('mail.qty')}: ${i.qty}</span></td>
  <td style="padding:12px 0;border-bottom:1px solid ${LINE};vertical-align:top;text-align:right;white-space:nowrap;font-size:14px;font-weight:600;color:${INK}">${escapeHtml(i.price)}</td>
</tr>`;
  }).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 8px;font-family:${FONT}">${rows}</table>`;
}

function totalsTable(totals: [string, string, boolean?][]) {
  const rows = totals.map(([k, v, strong]) => `<tr>
  <td style="padding:4px 0;font-size:${strong ? 16 : 14}px;font-weight:${strong ? 800 : 400};color:${strong ? INK : MUTED}">${escapeHtml(k)}</td>
  <td style="padding:4px 0;text-align:right;font-size:${strong ? 16 : 14}px;font-weight:${strong ? 800 : 400};color:${INK}">${escapeHtml(v)}</td>
</tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;font-family:${FONT}">${rows}</table>`;
}

function legalSections(sections: EmailSpec['legal']) {
  if (!sections?.length) return '';
  return `<div style="border-top:1px solid ${LINE};margin:10px 0 0;padding:18px 0 8px">${sections.map(({ h, p: lines }) =>
    `<h2 style="margin:0 0 8px;font-size:${lines.length ? 14 : 17}px;line-height:1.4;color:${INK}">${escapeHtml(h)}</h2>${lines.map((s) => `<p style="margin:0 0 10px;font-size:13px;line-height:1.55;color:#334155">${rich(s)}</p>`).join('')}`
  ).join('')}</div>`;
}

/** Tags a link to our own site; leaves mailto:, carriers and anything else alone. */
export function withUtm(url: string, campaign: string, base = SITE_CONFIG.domain): string {
  let origin = base; try { origin = new URL(base).origin; } catch {}
  if (!url.startsWith(origin) || url.includes('utm_')) return url;
  const u = new URL(url);
  u.searchParams.set('utm_source', 'email');
  u.searchParams.set('utm_medium', 'flow');
  u.searchParams.set('utm_campaign', campaign);
  return u.toString();
}

export function renderEmail(spec: EmailSpec, base = SITE_CONFIG.domain): string {
  const de = MARKET.id === 'de';
  const a = SITE_CONFIG.address;
  const logo = `${base}/logo.png`;
  const logoWidth = de ? 220 : 168;
  const legal = `${escapeHtml(SITE_CONFIG.fullName)} · ${escapeHtml(a.street)}, ${escapeHtml(a.postal)} ${escapeHtml(a.city)}${de ? `, ${t('footer.netherlands')}` : ''} · ${t('inv.kvk')} ${escapeHtml(SITE_CONFIG.kvk)}${SITE_CONFIG.btw ? ` · ${t('inv.vatId')} ${escapeHtml(SITE_CONFIG.btw)}` : ''}`;
  const links = [
    [`${base}/${slug('bestelling-volgen')}`, t('track.title')],
    [`${base}/${slug('verzending-en-retour')}`, t('link.shipping')],
    [`${base}/${slug('herroepen')}`, t('withdraw.title')],
    [`${base}/${slug('contact')}`, t('link.contact')],
    ...(de ? [[`${base}/impressum`, t('link.imprint')], [`${base}/${slug('privacybeleid')}`, t('link.privacy')]] : []),
  ].map(([u, l]) => `<a href="${escapeHtml(u)}" style="color:${MUTED};text-decoration:underline">${escapeHtml(l)}</a>`).join(' &nbsp;·&nbsp; ');

  return `<!doctype html>
<html lang="${MARKET.htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(spec.title)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9">
${spec.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(spec.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>` : ''}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f1f5f9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;font-family:${FONT}">
  <tr><td style="padding:0 0 14px">
    <a href="${escapeHtml(base)}" style="text-decoration:none"><img src="${escapeHtml(logo)}" width="${logoWidth}" alt="${escapeHtml(SITE_CONFIG.name)}" style="display:block;width:${logoWidth}px;height:auto;border:0"></a>
  </td></tr>
  <tr><td style="background:#ffffff;border:1px solid ${LINE};border-top:4px solid ${ACCENT};border-radius:4px;padding:30px 30px 10px">
    <h1 style="margin:0 0 16px;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:600;color:${INK}">${escapeHtml(spec.title)}</h1>
    ${spec.greeting ? p(spec.greeting) : ''}
    ${(spec.paragraphs ?? []).map((s) => p(s)).join('')}
    ${spec.items?.length ? itemsTable(spec.items, base) : ''}
    ${spec.totals?.length ? totalsTable(spec.totals) : ''}
    ${spec.cta ? button(spec.cta.label, spec.campaign ? withUtm(spec.cta.url, spec.campaign, base) : spec.cta.url) : ''}
    ${spec.note ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px"><tr><td style="background:#fffaf8;border:1px solid #f5d6c8;border-radius:4px;padding:14px 16px;font-size:14px;line-height:1.55;color:${INK}">${rich(spec.note)}</td></tr></table>` : ''}
    ${(spec.after ?? []).map((s) => linkLine(s) ?? p(s, `font-size:14px;color:#334155`)).join('')}
    <p style="margin:6px 0 16px;font-size:14px;line-height:1.6;color:${INK}">${t('mail.callUs')} <a href="tel:${escapeHtml(SITE_CONFIG.phoneTel)}" style="color:${ACCENT}">${escapeHtml(SITE_CONFIG.phone)}</a> ${t('mail.orReply')}</p>
    ${legalSections(spec.legal)}
  </td></tr>
  <tr><td style="padding:18px 8px 0;font-size:12px;line-height:1.6;color:${MUTED};text-align:center">
    ${spec.reason ? `<p style="margin:0 0 8px">${escapeHtml(spec.reason)}${spec.unsubscribeUrl ? ` <a href="${escapeHtml(spec.unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline">${t('mail.unsubscribe')}</a>.` : ''}</p>` : ''}
    <p style="margin:0 0 8px">${links}</p>
    <p style="margin:0">${legal}</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}
