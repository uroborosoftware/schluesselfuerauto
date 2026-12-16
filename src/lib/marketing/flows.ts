import { categoryPath, slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { COUPON_SOURCE, couponEmail } from '@/lib/coupon';
import { renderEmail, type EmailSpec } from '@/lib/mailHtml';
import { consentConfirmed } from './consent';
import { couponMail } from './couponMail';
import { senderLines } from './mailFooter';
import { formatRef, normalEmail, unsubscribeToken, type Ref } from './unsubscribeToken';

/**
 * The automatic marketing mails of the German shop, as one pure planner.
 *
 * planMarketing() takes a snapshot of the data (orders, coupon leads, reviews,
 * the suppression list, what was sent before) and returns, per candidate,
 * whether it would get a mail today and why or why not. It sends nothing and
 * touches no network; the runner (runner.ts) decides whether anything is sent,
 * and the dry-run script prints the same plan for a human to read.
 *
 * Rules every flow shares (each one has a check in scripts/check-marketing.mts):
 *   - consent: asked for AND confirmed by the owner of the inbox, on this very
 *     order or lead (consent.ts). Pending is no. § 7 Abs. 3 UWG (existing
 *     customers) is not used: no objection was offered when old addresses were
 *     collected. A review request is advertising too (BGH VI ZR 225/17).
 *   - suppression: an address that unsubscribed, complained (marked as spam)
 *     or hard-bounced is never selected again, by any flow, from any record.
 *   - once: one mail per flow per order/lead, ever.
 *   - frequency: at most one flow mail per address per 14 days, no exception.
 *   - a daily cap (25) across all flows.
 *   - no unsubscribe link (secret missing) = no mail.
 *   - a backlog window: when the switch is first turned on, only what became
 *     due in the last days is mailed, not two years of it.
 *
 * Texts: German only, like this shop. No price, discount, delivery time or
 * guarantee; the one exception is coupon_reminder, whose reader asked for that
 * code. Every subject names the shop and says what the mail is (§ 6 Abs. 2 DDG).
 *
 * Not taken over from the Dutch shop: lead_followup. It answers price requests
 * that came with consent, and no German form asks for consent with a request.
 */
export type FlowId = 'abandoned_checkout' | 'program_help' | 'review_request' | 'spare_key' | 'battery' | 'coupon_reminder';
/** In order of priority: the first one due takes the address's 14 days. */
export const FLOW_IDS: FlowId[] = ['abandoned_checkout', 'program_help', 'review_request', 'coupon_reminder', 'spare_key', 'battery'];

export interface OrderLine { slug?: string; title: string; quantity?: number; image?: string | null; service?: string; coupon?: number }

export interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  email: string;
  name: string;
  items: OrderLine[] | unknown;
  created_at: string;
  paid_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  return_requested_at?: string | null;
  mollie_payment_id?: string | null;
  consent_marketing?: boolean | null;
  consent_requested_at?: string | null;
  consent_at?: string | null;
  /** What Mollie says about an unpaid order right now (the run looks it up). Absent = unknown = no reminder. */
  payment?: { status: string; method: string | null } | null;
}

export interface LeadRow {
  id: string;
  email?: string | null;
  source?: string | null;
  consent_marketing?: boolean | null;
  consent_requested_at?: string | null;
  consent_at?: string | null;
}

export type SuppressionReason = 'unsubscribed' | 'complained' | 'bounced';
export interface SuppressionRow { email: string; reason: SuppressionReason; created_at: string }
export interface SendRow { flow: FlowId; ref: string; email: string; sent_at: string }

export interface Snapshot {
  now: Date;
  orders: OrderRow[];
  leads: LeadRow[];
  /** Orders with at least one review in product_reviews. */
  reviewedOrderIds: string[];
  suppressions: SuppressionRow[];
  sends: SendRow[];
}

export interface PlanOptions {
  /** The signed page that finishes an unpaid order (/bestellung/<id>/<token>/fortsetzen), null without a secret. */
  resumeUrl: (orderId: string) => string | null;
  /** Catalogue category of a product slug (src/lib/catalog.ts), null when unknown. */
  categoryOf: (slug: string) => string | null;
  /** The discount code that belongs to an address (src/lib/couponCode.ts); null = no reminder. */
  couponCode: (email: string) => string | null;
  /** MARKETING_LINK_SECRET; empty = no unsubscribe link = nothing is sent. */
  linkSecret: string;
  /** The personal review page for an order (/review/<id>/<token>), null without a secret. */
  reviewUrl: (orderId: string) => string | null;
  /** Plan only these; absent = all. */
  flows?: FlowId[];
  dailyCap?: number;
}

export interface Mail { to: string; subject: string; text: string; html: string; unsubscribeUrl: string; oneClickUrl: string }

export interface Decision {
  flow: FlowId;
  ref: string;
  email: string;
  /** send = would be mailed today; skip = due but stopped; later = not due (yet / any more). */
  status: 'send' | 'skip' | 'later';
  reason: string;
  mail?: Mail;
}

/* ── timing, in days unless it says hours ────────────────────────────────── */

const DAY = 24 * 60 * 60 * 1000;
export const TIMING = {
  /** Unfinished checkout: 2 hours after the order was created and not paid. */
  abandonedAfterHours: 2,
  /** Help with the key: 3 days after it arrived, for a key or housing bought without one of our services. */
  programHelpAfter: 3,
  reviewAfter: 6,
  /** Discount code confirmed but not used: one reminder. */
  couponAfter: 3,
  spareKeyAfter: 30,
  /** Battery: 11 months after a housing arrived. */
  batteryAfter: 330,
  /**
   * How long after becoming due a mail may still go out. The review window is
   * longer than 14 days on purpose: it has to outlast the pause after program_help.
   */
  window: { abandoned_checkout: 3, program_help: 7, review_request: 14, coupon_reminder: 5, spare_key: 14, battery: 30 } satisfies Record<FlowId, number>,
  minGapDays: 14,
};
export const DAILY_CAP = 25;

/** A key with a chip has to be programmed at the car; one without a chip has not. */
const CHIP_KEY_CATEGORIES = ['afstandsbedieningen', 'transpondersleutels', 'smart-keys', 'universal-remotes', 'motorsleutels'];
export const KEY_CATEGORIES = [...CHIP_KEY_CATEGORIES, 'sleutels-zonder-chip'];
export const HOUSING_CATEGORIES = ['behuizingen'];
/** src/content/de/advies.ts */
export const GUIDES = { key: 'autoschluessel-anlernen-programmieren', housing: 'autoschluessel-gehaeuse-wechseln' };

const PAID = ['paid', 'processing', 'shipped', 'delivered'];

const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : NaN);
const greeting = (name: string | null | undefined) => (name?.trim() ? `Guten Tag ${name.trim()},` : 'Guten Tag,');
const linesOf = (o: OrderRow): OrderLine[] => (Array.isArray(o.items) ? (o.items as OrderLine[]) : []);
/** When the parcel was (probably) there. Germany is farther than one day from Bussum: shipped + 3 days. NaN as long as nobody says it left. */
const arrivedAt = (o: OrderRow) =>
  Number.isFinite(time(o.delivered_at)) ? time(o.delivered_at)
  : Number.isFinite(time(o.shipped_at)) ? time(o.shipped_at) + 3 * DAY
  : ['shipped', 'delivered'].includes(o.status) ? time(o.paid_at) + 8 * DAY
  : NaN;

/* ── the mails ───────────────────────────────────────────────────────────── */

const SHOP = SITE_CONFIG.name;
const CALL = `Telefonisch erreichen Sie uns unter ${SITE_CONFIG.phone}.`;
const orderReason = (o: OrderRow) =>
  `Werbe-E-Mail: Sie erhalten sie, weil Sie bei Ihrer Bestellung ${o.order_number} darin eingewilligt und dies per E-Mail bestätigt haben.`;

type Built = { subject: string; text: string; html: string };

/** One mail from its parts, so the plain text and the HTML always say the same. */
function orderMail(o: OrderRow, unsubscribeUrl: string, m: {
  campaign: FlowId; subject: string; title: string; paragraphs: string[]; items?: boolean; cta?: EmailSpec['cta']; after: string[];
}): Built {
  const items = m.items ? linesOf(o).map((l) => ({ title: l.title, qty: l.quantity ?? 1, price: '', image: l.image ?? null })) : [];
  const reason = orderReason(o);
  return {
    subject: m.subject,
    text: [
      greeting(o.name),
      ...m.paragraphs,
      ...(items.length ? [items.map((i) => `  ${i.qty}× ${i.title}`).join('\n')] : []),
      ...(m.cta ? [`${m.cta.label}: ${m.cta.url}`] : []),
      ...m.after,
      `Mit freundlichen Grüßen\n${SHOP}`,
      `---\n${reason}\nMit einem Klick abmelden: ${unsubscribeUrl}`,
      senderLines(),
    ].join('\n\n'),
    html: renderEmail({ title: m.title, campaign: m.campaign, greeting: greeting(o.name), paragraphs: m.paragraphs, items, cta: m.cta, after: m.after, reason, unsubscribeUrl }),
  };
}

export const MAILS = {
  abandoned_checkout: (o: OrderRow, resumeUrl: string, u: string) => orderMail(o, u, {
    campaign: 'abandoned_checkout',
    subject: `Erinnerung von ${SHOP}: Ihre Bestellung ist noch nicht abgeschlossen`,
    title: 'Ihre Bestellung ist noch nicht abgeschlossen',
    paragraphs: ['Sie haben bei uns Artikel ausgewählt, die Zahlung wurde aber nicht abgeschlossen. Es wurde nichts abgebucht.'],
    items: true,
    cta: { label: 'Bestellung abschließen', url: resumeUrl },
    after: [
      `Sie sind nicht sicher, ob es der richtige Schlüssel ist? Antworten Sie auf diese E-Mail mit Marke, Modell, Baujahr und einem Foto Ihres jetzigen Schlüssels, dann sehen wir es uns vor der Zahlung an. ${CALL}`,
      'Sie möchten die Artikel nicht mehr? Dann müssen Sie nichts tun.',
    ],
  }),
  /** What a customer needs when the parcel is opened. We do not come to the car in Germany, so this never offers that. */
  program_help: (o: OrderRow, kind: 'key' | 'housing', product: string, u: string) => orderMail(o, u, kind === 'key'
    ? {
        campaign: 'program_help',
        subject: `Tipp von ${SHOP}: So wird Ihr neuer Schlüssel angelernt`,
        title: 'So wird Ihr neuer Schlüssel angelernt',
        paragraphs: [
          `vor einigen Tagen haben wir Ihnen diesen Artikel geschickt: ${product}.`,
          'Ein neuer Schlüssel mit Transponder startet den Motor in der Regel erst, wenn er am Fahrzeug angelernt wurde. Dafür muss das Auto dabei sein, zum Beispiel bei einer Werkstatt oder einem Schlüsseldienst mit Diagnosegerät. Was Sie selbst tun können und was nicht, steht in unserem Ratgeber.',
        ],
        cta: { label: 'Zum Ratgeber: Schlüssel anlernen', url: `${SITE_CONFIG.domain}/${slug('advies')}/${GUIDES.key}` },
        after: [`Kommen Sie nicht weiter? Antworten Sie auf diese E-Mail und legen Sie am besten ein Foto bei. ${CALL}`, 'Funktioniert schon alles? Dann müssen Sie nichts tun.'],
      }
    : {
        campaign: 'program_help',
        subject: `Tipp von ${SHOP}: So wechseln Sie das Schlüsselgehäuse`,
        title: 'So wechseln Sie das Schlüsselgehäuse',
        paragraphs: [
          `vor einigen Tagen haben wir Ihnen diesen Artikel geschickt: ${product}.`,
          'Platine und Transponder aus Ihrem alten Schlüssel kommen in das neue Gehäuse. Übernehmen Sie beide, muss in der Regel nichts neu angelernt werden. Worauf es dabei ankommt, steht in unserem Ratgeber.',
        ],
        cta: { label: 'Zum Ratgeber: Gehäuse wechseln', url: `${SITE_CONFIG.domain}/${slug('advies')}/${GUIDES.housing}` },
        after: [`Kommen Sie nicht weiter? Antworten Sie auf diese E-Mail und legen Sie am besten ein Foto bei. ${CALL}`, 'Funktioniert schon alles? Dann müssen Sie nichts tun.'],
      }),
  /** Asks everybody, not only the happy ones: anything else would make the reviews misleading. */
  review_request: (o: OrderRow, reviewUrl: string, u: string) => orderMail(o, u, {
    campaign: 'review_request',
    subject: `Bitte um Ihre Bewertung: Ihr Einkauf bei ${SHOP}`,
    title: 'Wie zufrieden sind Sie mit Ihrem Einkauf?',
    paragraphs: [`vor Kurzem haben wir Ihnen Ihre Bestellung ${o.order_number} geschickt. Sind Sie zufrieden oder nicht? Beides hilft anderen Autofahrern bei der Auswahl. Wir freuen uns über eine kurze, ehrliche Bewertung.`],
    items: true,
    cta: { label: 'Bewertung schreiben', url: reviewUrl },
    after: ['Funktioniert etwas nicht wie erwartet? Antworten Sie auf diese E-Mail, dann sehen wir es uns gemeinsam an.'],
  }),
  spare_key: (o: OrderRow, product: string, u: string) => orderMail(o, u, {
    campaign: 'spare_key',
    subject: `Empfehlung von ${SHOP}: ein Ersatzschlüssel für Ihr Auto`,
    title: 'Haben Sie einen Ersatzschlüssel?',
    paragraphs: [
      `vor einiger Zeit haben Sie bei uns gekauft: ${product}.`,
      'Haben Sie für Ihr Auto auch einen zweiten Schlüssel? Wenn Sie wissen möchten, welcher Schlüssel passt, antworten Sie auf diese E-Mail mit Marke, Modell und Baujahr. Ein Schlüssel mit Transponder muss anschließend am Fahrzeug angelernt werden.',
    ],
    cta: { label: 'Autoschlüssel ansehen', url: `${SITE_CONFIG.domain}${categoryPath('afstandsbedieningen')}` },
    after: ['Sie haben schon einen Ersatzschlüssel? Dann müssen Sie nichts tun.'],
  }),
  battery: (o: OrderRow, product: string, u: string) => orderMail(o, u, {
    campaign: 'battery',
    subject: `Tipp von ${SHOP}: die Batterie in Ihrem Autoschlüssel`,
    title: 'Die Batterie in Ihrem Autoschlüssel',
    paragraphs: [
      `vor knapp einem Jahr haben Sie bei uns gekauft: ${product}.`,
      'Reagiert das Auto erst aus der Nähe oder nicht bei jedem Tastendruck? Dann ist oft die Batterie im Schlüssel schwach. Welche Batterie passt, steht meist auf der alten Batterie oder in der Bedienungsanleitung.',
    ],
    cta: { label: 'Schlüsselbatterien ansehen', url: `${SITE_CONFIG.domain}${categoryPath('batterijen')}` },
    after: ['Sie finden die richtige Batterie nicht? Antworten Sie auf diese E-Mail mit Marke, Modell und Baujahr.'],
  }),
};

/* ── the planner ─────────────────────────────────────────────────────────── */

interface Candidate {
  flow: FlowId;
  ref: Ref;
  email: string;
  dueAt: number;
  /** A stop condition that applies regardless of timing, or null. */
  stop: string | null;
  build: (unsubscribeUrl: string) => Built | string;
}

/** Why an unpaid order must not be reminded, or null. A bank transfer is under way for days while the order is still "pending". */
function paymentStop(p: OrderRow['payment']): string | null {
  if (!p) return 'payment_unknown';
  if (p.method === 'banktransfer' && p.status === 'open') return 'awaiting_transfer';
  return ['pending', 'authorized', 'paid'].includes(p.status) ? 'payment_in_progress' : null;
}

function orderCandidates(s: Snapshot, o: OrderRow, opts: PlanOptions): Candidate[] {
  const email = normalEmail(o.email ?? '');
  const ref: Ref = { kind: 'o', id: o.id };
  const out: Candidate[] = [];
  const lines = linesOf(o);
  const inCategory = (list: string[]) => lines.find((l) => list.includes((l.slug && opts.categoryOf(l.slug)) || ''));
  const keyLine = inCategory(KEY_CATEGORIES);
  const housingLine = inCategory(HOUSING_CATEGORIES);
  const boughtAgain = s.orders.some(
    (x) => x.id !== o.id && normalEmail(x.email ?? '') === email && PAID.includes(x.status) && time(x.created_at) > time(o.created_at)
  );
  const consent = consentConfirmed(o) ? null : 'no_consent';

  /*
   * Unfinished checkout. Only "pending": that is the only state the resume page
   * opens. "cancelled" is a payment that expired or an order the office stopped,
   * and the row does not say which of the two.
   */
  if (o.status === 'pending') {
    out.push({
      flow: 'abandoned_checkout', ref, email, dueAt: time(o.created_at) + TIMING.abandonedAfterHours * 60 * 60 * 1000,
      stop: consent ?? (boughtAgain ? 'bought_again' : !lines.length ? 'no_lines' : paymentStop(o.payment)),
      build: (u) => { const url = opts.resumeUrl(o.id); return url ? MAILS.abandoned_checkout(o, url, u) : 'no_resume_link'; },
    });
  }

  const arrived = arrivedAt(o);
  if (!Number.isFinite(arrived)) return out;
  const base = consent ?? (!PAID.includes(o.status) ? `order_${o.status}` : o.return_requested_at ? 'return_or_refund' : null);

  // Help with the key, when we did no work on it ourselves. Only a line that says product_only; a row without the field gets nothing.
  const helpKey = inCategory(CHIP_KEY_CATEGORIES);
  const helpLine = [helpKey, housingLine].find((l) => l?.service === 'product_only');
  if (helpLine) {
    out.push({
      flow: 'program_help', ref, email, dueAt: arrived + TIMING.programHelpAfter * DAY,
      stop: base ?? (lines.some((l) => l.service && l.service !== 'product_only') ? 'has_service' : null),
      build: (u) => MAILS.program_help(o, helpLine === helpKey ? 'key' : 'housing', helpLine.title.slice(0, 90), u),
    });
  }
  out.push({
    flow: 'review_request', ref, email, dueAt: arrived + TIMING.reviewAfter * DAY,
    stop: base ?? (s.reviewedOrderIds.includes(o.id) ? 'already_reviewed' : null),
    build: (u) => { const url = opts.reviewUrl(o.id); return url ? MAILS.review_request(o, url, u) : 'no_review_link'; },
  });
  if (keyLine) {
    out.push({
      flow: 'spare_key', ref, email, dueAt: arrived + TIMING.spareKeyAfter * DAY,
      stop: base ?? (boughtAgain ? 'bought_again' : null),
      build: (u) => MAILS.spare_key(o, keyLine.title.slice(0, 90), u),
    });
  }
  // The old electronics, and usually the old battery, went into the new housing.
  if (housingLine) {
    out.push({
      flow: 'battery', ref, email, dueAt: arrived + TIMING.batteryAfter * DAY,
      stop: base ?? (boughtAgain ? 'bought_again' : null),
      build: (u) => MAILS.battery(o, housingLine.title.slice(0, 90), u),
    });
  }
  return out;
}

/** Only contacts who asked for the discount code; nobody else on the leads table agreed to mail. */
function couponCandidate(s: Snapshot, l: LeadRow, opts: PlanOptions): Candidate | null {
  const email = normalEmail(l.email ?? '');
  if (!email || l.source !== COUPON_SOURCE) return null;
  // Same inbox = same code (couponEmail), so "used" and "bought" go by inbox too.
  const orders = s.orders.filter((o) => PAID.includes(o.status) && couponEmail(o.email ?? '') === couponEmail(email));
  const code = opts.couponCode(email);
  return {
    flow: 'coupon_reminder', ref: { kind: 'l', id: l.id }, email,
    dueAt: time(l.consent_at) + TIMING.couponAfter * DAY,
    stop: !consentConfirmed(l) ? 'no_consent'
      : orders.some((o) => linesOf(o).some((i) => Number(i.coupon) > 0)) ? 'coupon_used'
      : orders.some((o) => time(o.created_at) > time(l.consent_at)) ? 'bought_again'
      : !code ? 'no_coupon_code' : null,
    build: (u) => couponMail(code!, u, 'coupon_reminder'),
  };
}

export function planMarketing(s: Snapshot, opts: PlanOptions): Decision[] {
  const now = s.now.getTime();
  const cap = opts.dailyCap ?? DAILY_CAP;

  /*
   * Suppression is by address, whatever record it came from. There is no
   * "resubscribe by placing an order": anyone can type anyone's address into
   * a checkout, so lifting a suppression is left to the office, by hand.
   */
  const suppressed = new Map(s.suppressions.map((x) => [normalEmail(x.email), x.reason]));
  const sentKey = new Set(s.sends.map((x) => `${x.flow}|${x.ref}`));
  const lastSent = new Map<string, number>();
  for (const x of s.sends) {
    const e = normalEmail(x.email);
    lastSent.set(e, Math.max(lastSent.get(e) ?? 0, time(x.sent_at)));
  }
  const today = s.now.toISOString().slice(0, 10);
  let sentToday = s.sends.filter((x) => time(x.sent_at) >= Date.parse(today)).length;

  const candidates = [
    ...s.orders.flatMap((o) => orderCandidates(s, o, opts)),
    ...s.leads.map((l) => couponCandidate(s, l, opts)).filter((c): c is Candidate => c !== null),
  ].filter((c) => !opts.flows || opts.flows.includes(c.flow));
  // Fixed order: flow priority, then oldest due first. The cap and the 14-day gap then pick deterministically.
  candidates.sort((a, b) => FLOW_IDS.indexOf(a.flow) - FLOW_IDS.indexOf(b.flow) || a.dueAt - b.dueAt);

  const out: Decision[] = [];
  for (const c of candidates) {
    const ref = formatRef(c.ref);
    const d = (status: Decision['status'], reason: string, mail?: Mail) => out.push({ flow: c.flow, ref, email: c.email, status, reason, mail });

    if (sentKey.has(`${c.flow}|${ref}`)) { d('later', 'already_sent'); continue; }
    // Without a date there is nothing to be due: no consent_at, for one.
    if (!Number.isFinite(c.dueAt)) { d('skip', c.stop ?? 'no_date'); continue; }
    if (now < c.dueAt) { d('later', `due_${new Date(c.dueAt).toISOString().slice(0, 10)}`); continue; }
    if (now > c.dueAt + TIMING.window[c.flow] * DAY) { d('later', 'window_passed'); continue; }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) { d('skip', 'no_valid_email'); continue; }
    const sup = suppressed.get(c.email) ?? suppressed.get(couponEmail(c.email));
    if (sup) { d('skip', sup); continue; }
    if (c.stop) { d('skip', c.stop); continue; }
    if (now - (lastSent.get(c.email) ?? 0) < TIMING.minGapDays * DAY) { d('skip', 'mailed_recently'); continue; }
    if (sentToday >= cap) { d('skip', 'daily_cap'); continue; }

    const token = unsubscribeToken(opts.linkSecret, c.ref, c.email);
    if (!token) { d('skip', 'no_unsubscribe_link'); continue; }
    const unsubscribeUrl = `${SITE_CONFIG.domain}/${slug('afmelden')}/${ref}/${token}`;
    const built = c.build(unsubscribeUrl);
    if (typeof built === 'string') { d('skip', built); continue; }

    d('send', 'due', { to: c.email, ...built, unsubscribeUrl, oneClickUrl: `${SITE_CONFIG.domain}/api/afmelden/${ref}/${token}` });
    lastSent.set(c.email, now);
    sentToday += 1;
  }
  return out;
}

/* ── the switch ──────────────────────────────────────────────────────────── */

/**
 * Two keys, both off by default: MARKETING_MAIL_ENABLED=true, and the flows by
 * name in MARKETING_FLOWS (e.g. "review_request,spare_key"). Anything else —
 * unset, "1", "yes", a typo — is off.
 */
export function enabledFlows(env: Record<string, string | undefined>): FlowId[] {
  if (env.MARKETING_MAIL_ENABLED !== 'true') return [];
  const asked = (env.MARKETING_FLOWS ?? '').split(',').map((s) => s.trim());
  return FLOW_IDS.filter((f) => asked.includes(f));
}
