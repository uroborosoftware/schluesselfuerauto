import { SITE_CONFIG } from '@/config/site.config';
import { MARKET, slug } from '@/config/market';
import { formatPrice } from '@/lib/money';
import { SELLER_DE, WIDERRUF_DE, WIDERRUF_FORMULAR_DE, WIDERRUF_NOTES_DE, type LegalSection } from '@/content/de/legal';
import { readCompany } from '@/lib/company';
import { SERVICE_LABEL, SERVICE_NEEDS, type ServiceOption } from '@/lib/services';
import { renderEmail } from '@/lib/mailHtml';

/**
 * Transactional e-mail.
 *
 * A customer who pays currently receives nothing at all: no order number, no
 * confirmation of what was bought, no statement of the fourteen days they have
 * to change their mind. Sending that confirmation is not optional — BW 6:230v
 * lid 7 requires the trader to confirm the agreement on a durable medium
 * within a reasonable time after the order.
 *
 * Resend is used because it needs one API key and no SDK. Set:
 *
 *   RESEND_API_KEY=re_…
 *   MAIL_FROM="Schlüssel für Auto <bestellung@schluesselfuerauto.de>"   (optional)
 *
 * Without MAIL_FROM, mail goes out from SITE_CONFIG.mail.orders. A customer's
 * reply goes to SITE_CONFIG.mail.support unless a mail names its own reply-to.
 *
 * With no key configured nothing is sent and the failure is logged loudly
 * rather than swallowed — an order that silently sends no confirmation is a
 * complaint waiting to happen, and the log is where that gets noticed.
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export interface Mail {
  to: string;
  subject: string;
  /** Plain text. Line breaks are turned into paragraphs for the HTML part. */
  text: string;
  /** Branded HTML (src/lib/mailHtml.ts). Without it the text is wrapped in plain paragraphs. */
  html?: string;
  replyTo?: string;
  /** Extra headers, e.g. List-Unsubscribe on marketing mail (src/lib/marketing/runner.ts). */
  headers?: Record<string, string>;
  attachments?: { filename: string; content: Buffer }[];
}

/** Very small text-to-HTML: paragraphs only, everything escaped. */
function asHtml(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const body = escaped
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 1em">${block.replace(/\n/g, '<br>')}</p>`)
    .join('');

  return `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#0f172a;max-width:600px">${body}</div>`;
}

/** Resolves to Resend's message id (truthy) when accepted, false otherwise. */
export async function sendMail({ to, subject, text, html, replyTo, headers, attachments }: Mail): Promise<string | false> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error(
      `[email] RESEND_API_KEY is not configured — "${subject}" to ${to} was not sent`
    );
    return false;
  }

  const from = process.env.MAIL_FROM ?? `${SITE_CONFIG.name} <${SITE_CONFIG.mail.orders}>`;

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html: html ?? asHtml(text),
        reply_to: replyTo ?? SITE_CONFIG.mail.support,
        ...(headers ? { headers } : {}),
        ...(attachments?.length ? { attachments: attachments.map((a) => ({ filename: a.filename, content: a.content.toString('base64') })) } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      console.error('[email] provider rejected the message', await res.text());
      return false;
    }
    const json = (await res.json().catch(() => null)) as { id?: string } | null;
    return json?.id || 'sent';
  } catch (error) {
    console.error('[email] send failed', error);
    return false;
  }
}

interface OrderLine {
  title: string;
  quantity: number;
  lineTotal: number;
  /** Supplier's article number; office mail only. */
  supplierCode?: string | null;
  service?: ServiceOption;
  /** Discount code, already taken off lineTotal. */
  coupon?: number;
  /** Product photo (path under the shop or absolute), for the HTML part only. */
  image?: string | null;
}

const euro = (value: number) => `€${value.toFixed(2).replace('.', ',')}`;

/** What we do with this line, for orders placed with a service. */
const lineMeta = (i: OrderLine) =>
  [i.service && i.service !== 'product_only' ? SERVICE_LABEL[i.service] : null, i.coupon ? (MARKET.id === 'de' ? `Rabattcode −${formatPrice(i.coupon)}` : `kortingscode −${euro(i.coupon)}`) : null].filter(Boolean).join(', ') || null;
const serviceNote = (i: OrderLine) => (lineMeta(i) ? ` (${lineMeta(i)})` : '');

const oldKeyExpected = (items: OrderLine[]) =>
  items.some((i) => i.service && SERVICE_NEEDS[i.service]?.oldKey);

/** Where a posted key goes. The German pages print the returns address, so the mail names the same one unless the office set another. */
const sendInAddress = () => process.env.SEND_IN_ADDRESS?.replace(/\\n/g, '\n').trim()
  || (MARKET.id === 'de' ? `${SITE_CONFIG.fullName}\n${MARKET.address.street}\n${MARKET.address.postal} ${MARKET.address.city}\nNiederlande` : undefined);

function oldKeyInstructions(orderNumber: string): string {
  const address = sendInAddress();
  if (MARKET.id === 'de') {
    return [
      'Bitte senden Sie uns Ihren alten Schlüssel zu.',
      address ? `Versandadresse:\n${address}` : 'Die Versandadresse teilen wir Ihnen innerhalb eines Werktags in einer separaten E-Mail mit.',
      `Geben Sie Ihre Bestellnummer (${orderNumber}) an und legen Sie eine Kopie der Zulassungsbescheinigung Teil I bei. Die Versandkosten dafür tragen Sie selbst. Wir senden alles innerhalb von zwei Werktagen nach Eingang zurück.`,
    ].join('\n\n');
  }
  return [
    'U stuurt uw oude sleutel naar ons op.',
    address ? `Verzendadres:\n${address}` : 'Het verzendadres sturen wij u binnen één werkdag in een aparte e-mail.',
    `Vermeld uw bestelnummer (${orderNumber}) en stuur een kopie van uw kentekenbewijs mee. Wij sturen alles binnen twee werkdagen na ontvangst terug.`,
  ].join('\n\n');
}

const sectionsText = (secs: LegalSection[]) => secs.map((s) => `${s.h}\n\n${s.p.join('\n\n')}`).join('\n\n');

/** Public address of a page in this market, for the links in a German mail. */
const page = (key: string) => `${SITE_CONFIG.domain}/${slug(key)}`;

/**
 * German confirmation. Besides the order it carries, on a durable medium
 * (§ 312f Abs. 2 BGB, Art. 246a § 4 EGBGB), the full Widerrufsbelehrung and the
 * Muster-Widerrufsformular, taken from legal.ts so e-mail and website cannot
 * drift apart, and the AGB link. Both the text and the HTML part carry all of
 * it. No VAT rate is printed: see legal.ts.
 */
function orderConfirmationDe(order: Parameters<typeof orderConfirmation>[0]): Mail {
  const company = readCompany(order.internal_note);
  const lines = order.items.map((i) => `  ${i.quantity}× ${i.title}${serviceNote(i)} — ${formatPrice(i.lineTotal)}`).join('\n');
  const vat = order.total_inc - order.total_inc / (1 + MARKET.vatRate);
  const shipping = order.shipping_cost === 0 ? 'kostenlos' : formatPrice(order.shipping_cost);
  const form = WIDERRUF_FORMULAR_DE;
  const next = oldKeyExpected(order.items)
    ? oldKeyInstructions(order.order_number)
    : 'Lieferzeit: 3 bis 5 Werktage. Sie erhalten eine Nachricht, sobald das Paket unterwegs ist.';
  const recipient = company ? [company.name, `z. Hd. ${order.name}`] : [order.name];
  // No invoice, no link to one.
  const invoiceUrl = order.invoiceNumber ? order.invoiceUrl : null;
  const agb = `Unsere Allgemeinen Geschäftsbedingungen finden Sie unter ${page('algemene-voorwaarden')}.`;
  const battery = `Hinweise zur Batterieentsorgung: ${SITE_CONFIG.domain}/batteriegesetz`;
  const withdraw = `Vertrag widerrufen: ${page('herroepen')}`;

  const text = `Guten Tag ${order.name},

vielen Dank für Ihre Bestellung bei ${SITE_CONFIG.name}. Wir haben Ihre Zahlung erhalten.

Bestellnummer: ${order.order_number}

${lines}

Versandkosten: ${shipping}
Gesamtbetrag: ${formatPrice(order.total_inc)} (inkl. MwSt.)
Darin enthaltene MwSt.: ${formatPrice(vat)}
${order.invoiceNumber ? `\nRechnungsnummer: ${order.invoiceNumber}${invoiceUrl ? `\nRechnung herunterladen (PDF): ${invoiceUrl}` : ''}\n` : ''}${order.statusUrl ? `\nBestellung verfolgen: ${order.statusUrl}\n` : ''}
Lieferanschrift:
${recipient.join('\n')}
${order.street}
${order.postcode} ${order.city}

${next}

${agb}
${battery}

Fragen? Rufen Sie uns an unter ${SITE_CONFIG.phone} oder antworten Sie auf diese E-Mail.

${SELLER_DE}
KvK-Nummer: ${SITE_CONFIG.kvk}${SITE_CONFIG.btw ? `\nUSt-IdNr.: ${SITE_CONFIG.btw}` : ''}
${SITE_CONFIG.domain}

==============================
WIDERRUFSBELEHRUNG
==============================

${sectionsText(WIDERRUF_DE)}

${withdraw}

${sectionsText(WIDERRUF_NOTES_DE)}

------------------------------
${form.h}
${form.intro}

${form.lines.join('\n')}

${form.footnote}`;

  const html = renderEmail({
    preheader: `Bestellnummer ${order.order_number} · ${formatPrice(order.total_inc)} bezahlt`,
    title: 'Vielen Dank für Ihre Bestellung',
    greeting: `Guten Tag ${order.name},`,
    paragraphs: [`vielen Dank für Ihre Bestellung bei ${SITE_CONFIG.name}. Wir haben Ihre Zahlung erhalten. Ihre Bestellnummer lautet ${order.order_number}.`],
    items: order.items.map((i) => ({ title: i.title, qty: i.quantity, price: formatPrice(i.lineTotal), meta: lineMeta(i), image: i.image ?? null })),
    totals: [
      ['Versandkosten', shipping],
      ['Gesamtbetrag (inkl. MwSt.)', formatPrice(order.total_inc), true],
      ['Darin enthaltene MwSt.', formatPrice(vat)],
      ...(order.invoiceNumber ? [['Rechnungsnummer', order.invoiceNumber] as [string, string]] : []),
    ],
    cta: order.statusUrl ? { label: 'Bestellung verfolgen', url: order.statusUrl } : undefined,
    note: `${next}\n\nLieferanschrift:\n${[...recipient, order.street, `${order.postcode} ${order.city}`].join('\n')}`,
    after: [
      ...(invoiceUrl ? [`Rechnung herunterladen (PDF): ${invoiceUrl}`] : []),
      agb,
      battery,
    ],
    legal: [
      { h: 'Widerrufsbelehrung', p: [] },
      ...WIDERRUF_DE,
      { h: 'Online widerrufen', p: [withdraw] },
      ...WIDERRUF_NOTES_DE,
      { h: form.h, p: [form.intro, ...form.lines, form.footnote] },
      { h: 'Verkäufer', p: [`${SELLER_DE}\nKvK-Nummer: ${SITE_CONFIG.kvk}${SITE_CONFIG.btw ? `\nUSt-IdNr.: ${SITE_CONFIG.btw}` : ''}`] },
    ],
  });

  return { to: order.email, subject: `Bestellung ${order.order_number} — Bestätigung`, text, html };
}

/**
 * The confirmation the customer gets once Mollie reports the payment as paid.
 *
 * It carries what the law asks for on a durable medium: what was bought, what
 * it cost, where it goes, and the fourteen days — including the fact that a
 * key cut or programmed for their car is excluded from it.
 */
export function orderConfirmation(order: {
  order_number: string;
  name: string;
  email: string;
  street: string;
  postcode: string;
  city: string;
  items: OrderLine[];
  total_inc: number;
  shipping_cost: number;
  needs_technician: boolean;
  /** Personal status page (src/lib/reviewToken.ts orderUrl); absent without a secret. */
  statusUrl?: string | null;
  invoiceNumber?: string | null;
  /** Downloads the pdf (…/factuur/pdf). */
  invoiceUrl?: string | null;
  /** Only read for the company name; the rest of it is the office's. */
  internal_note?: string | null;
}): Mail {
  if (MARKET.id === 'de') return orderConfirmationDe(order);
  const company = readCompany(order.internal_note);
  const lines = order.items
    .map((i) => `  ${i.quantity}× ${i.title}${serviceNote(i)} — ${euro(i.lineTotal)}`)
    .join('\n');

  const text = `Beste ${order.name},

Bedankt voor uw bestelling bij ${SITE_CONFIG.name}. Wij hebben uw betaling ontvangen.

Bestelnummer: ${order.order_number}

${lines}

Verzendkosten: ${order.shipping_cost === 0 ? 'gratis' : euro(order.shipping_cost)}
Totaal betaald: ${euro(order.total_inc)} (incl. btw)
Waarvan btw (21%): ${euro(order.total_inc - order.total_inc / 1.21)}
${order.invoiceNumber ? `\nFactuurnummer: ${order.invoiceNumber}${order.invoiceUrl ? `\nFactuur downloaden (pdf): ${order.invoiceUrl}` : ''}\n` : ''}${order.statusUrl ? `\nUw bestelling volgen: ${order.statusUrl}\n` : ''}
Bezorgadres:
${company ? `${company.name}
t.a.v. ` : ''}${order.name}
${order.street}
${order.postcode} ${order.city}

${
  [
    order.needs_technician
      ? 'U heeft gekozen voor een monteurbezoek. Wij bellen u binnen één werkdag om een tijd af te spreken. Houd uw kenteken en een legitimatiebewijs bij de hand — zonder eigendomsbewijs werken wij niet aan een voertuig.'
      : null,
    oldKeyExpected(order.items) ? oldKeyInstructions(order.order_number) : null,
    !order.needs_technician && !oldKeyExpected(order.items)
      ? 'Uw bestelling is binnen 3 tot 5 werkdagen bij u. U ontvangt een bericht zodra het pakket onderweg is.'
      : null,
  ].filter(Boolean).join('\n\n')
}

Bedenktijd: u mag de bestelling binnen 14 dagen na ontvangst retourneren, zolang het artikel ongebruikt is. Uit de verpakking halen en bekijken mag. Sleutels die wij op uw verzoek hebben gefreesd of ingeleerd zijn op maat gemaakt en vallen daarbuiten. Is een sleutel ingeleerd (of is dat geprobeerd), gefreesd, geopend of is er elektronica in overgezet, dan is hij niet meer te verkopen en krijgt u bij retour niets terug. De volledige regeling staat op ${SITE_CONFIG.domain}/verzending-en-retour#retour. Herroepen kan online via ${SITE_CONFIG.domain}/herroepen, met het formulier hieronder, of met een gewone e-mail.

Vragen? Bel ${SITE_CONFIG.phone} of antwoord op deze e-mail.

${SITE_CONFIG.fullName}, ${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}
KvK ${SITE_CONFIG.kvk}${SITE_CONFIG.btw ? ` · Btw ${SITE_CONFIG.btw}` : ''}
${SITE_CONFIG.email} · ${SITE_CONFIG.domain}

---
Modelformulier voor herroeping
(alleen invullen en terugsturen als u de overeenkomst wilt herroepen)

Aan: ${SITE_CONFIG.fullName}, ${SITE_CONFIG.email}
Ik deel u hierbij mede dat ik onze overeenkomst betreffende de verkoop van de volgende producten herroep:
Bestelnummer: ${order.order_number}
Besteld op / ontvangen op:
Naam:
Adres:
Datum:`;

  const html = renderEmail({
    preheader: `Bestelnummer ${order.order_number} · ${euro(order.total_inc)} betaald`,
    title: 'Bedankt voor uw bestelling',
    campaign: 'order_confirmation',
    greeting: `Beste ${order.name},`,
    paragraphs: [`Wij hebben uw betaling ontvangen. Uw bestelnummer is ${order.order_number}.`],
    items: order.items.map((i) => ({ title: i.title, qty: i.quantity, price: euro(i.lineTotal), meta: lineMeta(i), image: i.image ?? null })),
    totals: [
      ['Verzendkosten', order.shipping_cost === 0 ? 'Gratis' : euro(order.shipping_cost)],
      ['Totaal betaald (incl. btw)', euro(order.total_inc), true],
      ['Waarvan btw (21%)', euro(order.total_inc - order.total_inc / 1.21)],
      ...(order.invoiceNumber ? [['Factuurnummer', order.invoiceNumber] as [string, string]] : []),
    ],
    cta: order.statusUrl ? { label: 'Bestelling volgen', url: order.statusUrl } : undefined,
    note: [
      order.needs_technician ? 'Monteurbezoek: wij bellen u binnen één werkdag om een tijd af te spreken. Houd uw kenteken en een legitimatiebewijs bij de hand.' : null,
      oldKeyExpected(order.items) ? oldKeyInstructions(order.order_number) : null,
      !order.needs_technician && !oldKeyExpected(order.items) ? 'Uw bestelling is binnen 3 tot 5 werkdagen bij u. U ontvangt een bericht met track & trace zodra het pakket onderweg is.' : null,
      `Bezorgadres: ${company ? `${company.name}, t.a.v. ` : ''}${order.name}, ${order.street}, ${order.postcode} ${order.city}`,
    ].filter(Boolean).join('\n\n'),
    after: [
      ...(order.invoiceUrl ? [`Uw factuur downloaden (pdf): ${order.invoiceUrl}`] : []),
      `Bedenktijd: u mag de bestelling binnen 14 dagen na ontvangst retourneren, zolang het artikel ongebruikt is. Sleutels die wij op uw verzoek hebben gefreesd of ingeleerd zijn op maat gemaakt en vallen daarbuiten. Herroepen kan via ${SITE_CONFIG.domain}/herroepen; de volledige regeling staat op ${SITE_CONFIG.domain}/verzending-en-retour#retour.`,
    ],
  });

  return {
    to: order.email,
    subject: `Bestelling ${order.order_number} — bevestiging`,
    text,
    html,
  };
}

/** The copy that goes to the office, so an order cannot be missed. */
export function orderNotification(order: {
  order_number: string;
  name: string;
  email: string;
  phone: string | null;
  postcode: string;
  city: string;
  total_inc: number;
  needs_technician: boolean;
  items: OrderLine[];
  kenteken?: string | null;
  internal_note?: string | null;
}): Mail {
  const oldKey = oldKeyExpected(order.items);
  const company = readCompany(order.internal_note);
  const text = `Nieuwe betaalde bestelling: ${order.order_number}

${order.items.map((i) => `  ${i.quantity}× ${i.title}${serviceNote(i)}${i.supplierCode ? `  → bestellen als ${i.supplierCode}` : ''}`).join('\n')}

Totaal: ${euro(order.total_inc)}
${company ? `Bedrijf: ${company.name}${company.kvk ? ` — KvK ${company.kvk}` : ''}${company.btw ? ` — Btw ${company.btw}` : ''}${company.reference ? ` — Referentie ${company.reference}` : ''}
` : ''}Klant: ${order.name} — ${order.email}${order.phone ? ` — ${order.phone}` : ''}
Bezorging: ${order.postcode} ${order.city}${order.kenteken ? `\nKenteken: ${order.kenteken}` : ''}
${order.needs_technician ? 'MONTEURBEZOEK — bel de klant binnen één werkdag.' : ''}${oldKey ? `\nOUDE SLEUTEL OPSTUREN — ${sendInAddress() ? 'adres staat in de bevestiging aan de klant.' : 'mail de klant binnen één werkdag het verzendadres.'}` : ''}${order.internal_note?.includes('Sleutelcode:') ? '\nSleutelcode opgegeven: zie het CRM.' : ''}

Open in het CRM: ${SITE_CONFIG.origin}/admin/orders`;

  return {
    to: SITE_CONFIG.mail.office,
    subject: `${order.needs_technician ? '[MONTEUR] ' : ''}${oldKey ? '[OPSTUREN] ' : ''}Bestelling ${order.order_number} betaald`,
    text,
    replyTo: order.email,
  };
}

/** Where the customer follows the parcel. PostNL needs the postcode in the link. */
export function trackingUrl(carrier: string | null, code: string, postcode = ''): string {
  const c = encodeURIComponent(code.trim());
  const pc = postcode.replace(/\s/g, '').toUpperCase();
  const name = (carrier ?? '').toLowerCase().replace(/[^a-z]/g, '');
  if (MARKET.id === 'de') {
    switch (name) {
      case 'postnl': return `https://jouw.postnl.nl/track-and-trace/${c}-DE-${pc}`;
      case 'dhl': return `https://www.dhl.com/de-de/home/tracking/tracking-parcel.html?submit=1&tracking-id=${c}`;
      case 'ups': return `https://www.ups.com/track?loc=de_DE&tracknum=${c}`;
      case 'gls': return `https://gls-group.com/DE/de/paketverfolgung?match=${c}`;
      case 'dpd': return `https://tracking.dpd.de/status/de_DE/parcel/${c}`;
      default: return '';
    }
  }
  switch (name) {
    case 'postnl': return `https://jouw.postnl.nl/track-and-trace/${c}-${/^\d{4}$/.test(pc) ? 'BE' : 'NL'}-${pc}`;
    case 'dhl': return `https://www.dhl.com/nl-nl/home/tracking/tracking-parcel.html?submit=1&tracking-id=${c}`;
    case 'ups': return `https://www.ups.com/track?loc=nl_NL&tracknum=${c}`;
    case 'gls': return `https://gls-group.com/NL/nl/pakket-volgen?match=${c}`;
    case 'dpd': return `https://tracking.dpd.de/status/nl_NL/parcel/${c}`;
    default: return '';
  }
}

/** Sent once, when the office marks the order shipped in the CRM. */
export function orderShipped(order: {
  order_number: string;
  name: string;
  email: string;
  postcode: string;
  carrier: string | null;
  tracking_code: string;
  reviewUrl?: string | null;
  statusUrl?: string | null;
  /** Downloads the pdf (…/factuur/pdf). */
  invoiceUrl?: string | null;
}): Mail {
  const url = trackingUrl(order.carrier, order.tracking_code, order.postcode);
  if (MARKET.id === 'de') {
    const text = `Guten Tag ${order.name},

Ihre Bestellung ${order.order_number} ist unterwegs.

Versanddienstleister: ${order.carrier ?? '—'}
Sendungsnummer: ${order.tracking_code}${url ? `\nSendung verfolgen: ${url}` : ''}${order.statusUrl ? `\nIhre Bestellung: ${order.statusUrl}` : ''}${order.invoiceUrl ? `\nRechnung herunterladen (PDF): ${order.invoiceUrl}` : ''}

Das Paket wird in der Regel innerhalb von 1 bis 2 Werktagen zugestellt.
${order.reviewUrl ? `\nZufrieden? Nach Erhalt können Sie hier eine Bewertung schreiben, auf Wunsch mit Fotos:\n${order.reviewUrl}\n` : ''}
Fragen? Rufen Sie uns an unter ${SITE_CONFIG.phone} oder antworten Sie auf diese E-Mail.

${SITE_CONFIG.fullName} · ${SITE_CONFIG.domain}`;
    const html = renderEmail({
      preheader: `${order.carrier ?? 'Paket'} · ${order.tracking_code}`,
      title: 'Ihre Bestellung ist unterwegs',
      greeting: `Guten Tag ${order.name},`,
      paragraphs: [`Ihre Bestellung ${order.order_number} ist unterwegs. Das Paket wird in der Regel innerhalb von 1 bis 2 Werktagen zugestellt.`],
      totals: [['Versanddienstleister', order.carrier ?? '—'], ['Sendungsnummer', order.tracking_code]],
      cta: url ? { label: 'Sendung verfolgen', url } : order.statusUrl ? { label: 'Bestellung ansehen', url: order.statusUrl } : undefined,
      after: [
        ...(order.invoiceUrl ? [`Rechnung herunterladen (PDF): ${order.invoiceUrl}`] : []),
        ...(order.statusUrl && url ? [`Status Ihrer Bestellung: ${order.statusUrl}`] : []),
        ...(order.reviewUrl ? [`Zufrieden? Nach Erhalt können Sie hier eine Bewertung schreiben, auf Wunsch mit Fotos: ${order.reviewUrl}`] : []),
      ],
    });
    return { to: order.email, subject: `Ihre Bestellung ${order.order_number} wurde versandt`, text, html };
  }
  const text = `Beste ${order.name},

Uw bestelling ${order.order_number} is onderweg.

Vervoerder: ${order.carrier ?? '—'}
Track & trace: ${order.tracking_code}${url ? `\nVolg uw pakket: ${url}` : ''}${order.statusUrl ? `\nUw bestelling: ${order.statusUrl}` : ''}${order.invoiceUrl ? `\nFactuur downloaden (pdf): ${order.invoiceUrl}` : ''}

Meestal wordt het pakket binnen 1 tot 2 werkdagen bezorgd.
${order.reviewUrl ? `\nTevreden? Na ontvangst kunt u hier een review schrijven, met foto's als u wilt:\n${order.reviewUrl}\n` : ''}
Vragen? Bel ${SITE_CONFIG.phone} of antwoord op deze e-mail.

${SITE_CONFIG.fullName} · ${SITE_CONFIG.domain}`;

  const html = renderEmail({
    preheader: `${order.carrier ?? 'Pakket'} · ${order.tracking_code}`,
    title: 'Uw bestelling is onderweg',
    campaign: 'order_shipped',
    greeting: `Beste ${order.name},`,
    paragraphs: [`Bestelling ${order.order_number} is zojuist verzonden${order.carrier ? ` met ${order.carrier}` : ''}. Meestal wordt het pakket binnen 1 tot 2 werkdagen bezorgd.`],
    totals: [['Track & trace', order.tracking_code]],
    cta: url ? { label: 'Pakket volgen', url } : order.statusUrl ? { label: 'Bestelling bekijken', url: order.statusUrl } : undefined,
    after: [
      ...(order.invoiceUrl ? [`Uw factuur downloaden (pdf): ${order.invoiceUrl}`] : []),
      ...(order.statusUrl && url ? [`Status van uw bestelling: ${order.statusUrl}`] : []),
      ...(order.reviewUrl ? [`Tevreden? Na ontvangst kunt u hier een review schrijven, met foto's als u wilt: ${order.reviewUrl}`] : []),
    ],
  });
  return { to: order.email, subject: `Uw bestelling ${order.order_number} is verzonden`, text, html };
}
