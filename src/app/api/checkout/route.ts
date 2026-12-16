import { after, NextResponse } from 'next/server';
import { mollieKey as getMollieKey } from '@/lib/mollieKey';
import { createClient } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/config/site.config';
import { shippingFor, VAT_RATE } from '@/lib/catalog';
import { COUPON_AMOUNT, couponApplies, couponTerms } from '@/lib/coupon';
import { COUPON_REFUSAL, couponRefusal, personalCodeMark } from '@/lib/couponCode';
import { SHIP_COUNTRIES, type ShipCountry } from '@/lib/money';
import { getShopProductBySlug, overridesHealthy } from '@/lib/shopCatalog';
/*
 * From lib/services, not lib/cart: cart.ts is a client module, and a server
 * route importing from one gets client references instead of the values —
 * SERVICE_OPTIONS.includes() threw and every order 500'd.
 */
import {
  secondKeyDiscount,
  onlyLoose,
  LOOSE_REFUSAL,
  serviceTotal,
  SERVICE_LABEL,
  SERVICE_NEEDS,
  SERVICE_OPTIONS,
  servicesFor,
  type ServiceOption,
} from '@/lib/services';
import { inCoreArea } from '@/lib/serviceArea';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import { isB2B } from '@/lib/b2b';
import { companyNote, parseCompany } from '@/lib/company';
import { marketingConsentGiven, proofIp } from '@/lib/marketing/consent';
import { requestOrderConsent } from '@/lib/marketing/doubleOptIn';
import { rateLimit, rateLimitConfigured, getClientIp } from '@/lib/rateLimit';

/**
 * Creates an order and starts a Mollie payment.
 *
 * This replaces a mock that returned `{ url: '/success' }` without
 * taking any money — a checkout that reports success without a payment is
 * worse than no checkout at all, so this route fails closed: with no
 * MOLLIE_API_KEY configured it returns 503 and creates nothing.
 *
 * Prices are recalculated here from the catalogue. The basket lives in the
 * customer's localStorage and carries only slugs, quantities and a service
 * choice, so nothing the client sends can change what is charged.
 *
 * Required environment:
 *   MOLLIE_API_KEY   live_… or test_…
 * Optional:
 *   NEXT_PUBLIC_SITE_URL   for the redirect/webhook host in preview builds
 */

export const dynamic = 'force-dynamic';

const RATE_LIMIT = 20;
const RATE_WINDOW = 3600;

const MOLLIE_API = 'https://api.mollie.com/v2/payments';

interface IncomingLine {
  slug: unknown;
  quantity: unknown;
  service: unknown;
}

// The list lives in one place; a service added there is accepted here.
const SERVICES = SERVICE_OPTIONS;

const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  // No line breaks: a key code could otherwise add its own "Zakelijk:" line to the order note.
  const t = v.replace(/\p{Cc}+/gu, ' ').trim();
  return t ? t.slice(0, max) : null;
};

/**
 * AS24-26-K7Q2XM — random, so it can neither be guessed nor collide in the way
 * Date.now() % 100000 did. A collision is still retried against the unique
 * constraint below.
 */
function orderNumber(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `AS24-${String(new Date().getFullYear()).slice(2)}-${code}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTCODE_BE = /^[1-9]\d{3}$/;

/** For the failures a customer cannot fix: what to do now, never a technical reason. */
const callUs = () => `${t('api.unreachable')} ${SITE_CONFIG.phone}`;

/**
 * A refusal the customer sees. Until this existed only a Mollie or database
 * failure reached the log; a basket the shop would not sell, or a postcode it
 * would not accept, left no trace, so "why did five checkouts fail yesterday"
 * could not be answered. `code` and `detail` carry no customer data: field
 * names and product slugs only.
 */
function refuse(status: number, code: string, error: string, detail?: unknown, extra?: Record<string, unknown>) {
  console.warn('Checkout refused', JSON.stringify({ status, code, detail }));
  return NextResponse.json({ error, code, ...extra }, { status });
}

export async function POST(request: Request) {
  // An unthrottled order endpoint in production is a config error, not a
  // degraded mode. A transient Upstash failure still lets orders through.
  if (!rateLimitConfigured && process.env.NODE_ENV === 'production') {
    console.error('Rate limiting not configured — refusing checkout');
    return refuse(503, 'not_configured', callUs());
  }
  const ip = getClientIp(request);
  const limit = await rateLimit(`checkout:${ip}`, RATE_LIMIT, RATE_WINDOW);
  if (!limit.ok) return refuse(429, 'rate_limited', t('api.tooMany'));

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return refuse(400, 'bad_request', t('api.badRequest'));
  }

  // Honeypot — answer 200 so a bot learns nothing, but create nothing.
  if (typeof body.company === 'string' && body.company.trim() !== '') {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  /* ── recalculate the basket server-side ── */

  // Without the office's overrides the feed would sell unpublished products at
  // prices nobody set. Refuse rather than guess.
  if (!(await overridesHealthy())) {
    return refuse(503, 'overrides_unreadable', callUs());
  }

  const incoming = Array.isArray(body.lines) ? (body.lines as IncomingLine[]) : [];
  if (!incoming.length) {
    return refuse(400, 'empty_basket', t('shop.cartEmpty'));
  }

  const items: {
    slug: string; stockSlug: string; sku: string; supplierCode: string | null; title: string; quantity: number;
    service: ServiceOption; unitPrice: number; surcharge: number; discount: number; lineTotal: number;
    /** €5 welcome code, already taken off lineTotal. */
    coupon?: number;
    couponCode?: string;
  }[] = [];

  // What the customer had in the basket but cannot buy now — said out loud,
  // never silently dropped from an order they are about to pay for.
  const unavailable: string[] = [];
  const b2b = await isB2B();
  // Stock is checked against the basket total per product, not per line.
  const wanted = new Map<string, number>();

  for (const raw of incoming.slice(0, 50)) {
    const slug = clean(raw.slug, 120);
    if (!slug) continue;
    /*
     * Through the merged catalogue: a price the office corrected has to be the
     * price that is charged, and a product taken offline or out of stock must
     * not be sellable through a stale basket someone left open.
     */
    const product = await getShopProductBySlug(slug);
    const unitPrice = product?.price;
    const quantity = Math.min(20, Math.max(1, Math.floor(Number(raw.quantity)) || 1));
    const total = (wanted.get(slug) ?? 0) + quantity;
    wanted.set(slug, total);
    if (
      !product ||
      (product.audience !== 'public' && !b2b) ||
      !product.inStock ||
      unitPrice == null ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0 ||
      (product.stockQuantity != null && total > product.stockQuantity)
    ) {
      unavailable.push(product?.titleNl ?? slug);
      continue;
    }

    // A paid service this article is not sold with: say so, never quietly deliver the bare article instead.
    if (SERVICES.includes(raw.service as ServiceOption) && !servicesFor(product.category).includes(raw.service as ServiceOption)) {
      return refuse(400, 'service_not_offered', `${t('api.notOffered')} ${SERVICE_LABEL[raw.service as ServiceOption]} – ${product.titleNl}. ${t('api.adjustCart')}`, { slug, service: raw.service });
    }
    const service =
      SERVICES.includes(raw.service as ServiceOption)
        ? (raw.service as ServiceOption)
        : 'product_only';
    const surcharge = serviceTotal(service, quantity);
    const discount = secondKeyDiscount(product.category, unitPrice, quantity);

    items.push({
      slug,
      // product_overrides, where the counted stock lives, is keyed by the supplier's slug, not by the one in our address.
      stockSlug: product.supplierSlug ?? product.slug,
      sku: product.id,
      // What the office orders at the supplier; stays in the order record, never shown to the customer.
      supplierCode: product.supplierCode ?? null,
      title: product.titleNl,
      quantity,
      service,
      unitPrice,
      surcharge,
      discount,
      lineTotal: Math.round((unitPrice * quantity - discount + surcharge) * 100) / 100,
    });
  }

  if (unavailable.length) {
    return refuse(409, 'unavailable', `${t('api.unavailable')} ${unavailable.join(', ')}. ${t('api.adjustCart')}`, unavailable, { unavailable });
  }
  if (!items.length) {
    return refuse(400, 'no_valid_products', t('api.noProducts'));
  }
  if (onlyLoose(items)) return refuse(400, 'loose_battery_alone', LOOSE_REFUSAL);

  const articles = Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
  const country: ShipCountry = SHIP_COUNTRIES.find((c) => c === body.country) ?? SHIP_COUNTRIES[0];

  /* ── customer details ── */

  const email = clean(body.email, 160);
  const name = clean(body.name, 120);
  const phone = clean(body.phone, 40);
  const street = clean(body.street, 160);
  const postcode = clean(body.postcode, 12);
  const city = clean(body.city, 80);

  if (!email || !name || !street || !postcode || !city) {
    return refuse(400, 'missing_fields', t('api.required'));
  }
  if (!EMAIL.test(email)) {
    return refuse(400, 'bad_email', t('api.email'));
  }
  const company = parseCompany(body.business, country);
  if (typeof company === 'string') return refuse(400, 'bad_company', company);

  /* ── the discount code, then the totals ── */

  // The browser only sends a code it has shown as applied, so a code that does not hold stops the order: never charge more than was on screen.
  const code = clean(body.coupon, 40);
  if (code) {
    if (!couponApplies(articles, code)) return refuse(400, 'coupon_minimum', `${couponTerms(code)} ${t('coupon.err.remove')}`);
    const why = await couponRefusal(email, code);
    if (why) return refuse(why === 'unavailable' ? 503 : 400, `coupon_${why}`, `${COUPON_REFUSAL[why]} ${t('coupon.err.remove')}`);
    // Booked on the line worth most, so the confirmation, the invoice and the order in the CRM all add up without a negative line.
    const on = items.reduce((m, i) => (i.unitPrice * i.quantity > m.unitPrice * m.quantity ? i : m));
    on.coupon = COUPON_AMOUNT;
    Object.assign(on, personalCodeMark(code));
    on.lineTotal = Math.round((on.lineTotal - COUPON_AMOUNT) * 100) / 100;
  }
  const subtotal = Math.round((articles - (code ? COUPON_AMOUNT : 0)) * 100) / 100;
  // On the amount before the code: €5 off must not cost somebody the free shipping.
  const shipping = shippingFor(articles, country);
  const totalInc = Math.round((subtotal + shipping) * 100) / 100;
  const totalExVat = Math.round((totalInc / (1 + VAT_RATE)) * 100) / 100;

  /*
   * The postcode decides whether we can actually deliver, so it is checked
   * against the country the order goes to — not against the Netherlands by
   * default. Before this was market-aware the German shop rejected every
   * German order here: a 5-digit postcode failed the Dutch pattern and the
   * customer was told to check a postcode that was perfectly correct.
   *
   * The country is the customer's choice, never guessed from the postcode:
   * "1011" may be a Dutch one that is not finished.
   */
  if (country === 'BE') {
    if (!POSTCODE_BE.test(postcode)) return refuse(400, 'bad_postcode', t('api.postcodeBe'));
    if (items.some((i) => i.service === 'mobile_tech')) return refuse(400, 'no_technician_be', t('api.noTechBe'));
  } else if (!MARKET.postcodePattern.test(postcode)) {
    return refuse(400, 'bad_postcode', `${t('api.postcode')} ${MARKET.postcodeExample}`);
  }

  const needsTechnician = items.some((i) => i.service === 'mobile_tech');
  /*
   * Outside the standard provinces the visit is planned by phone first
   * (src/lib/serviceArea.ts). Dutch market only: inCoreArea() reads the first
   * four digits of a Dutch postcode, and a German one would be scored against
   * Dutch province ranges — Dusseldorf 40210 reads as the Betuwe. servicesFor()
   * already strips mobile_tech outside NL, so needsTechnician cannot be true
   * there; this guard makes that explicit rather than load-bearing-by-accident.
   */
  const byAppointment = MARKET.id === 'nl' && needsTechnician && !inCoreArea(postcode);
  /*
   * Cutting a blade and programming a key both need the vehicle, and both are
   * work we will not do for someone who cannot show the car is theirs. The
   * requirement is read from the service definition rather than hard-coded to
   * the technician option, so a new service cannot slip past it.
   */
  const needsKenteken = items.some((i) => SERVICE_NEEDS[i.service].kenteken);

  // Germany asks for the 17-character FIN in this field, not a plate.
  const kenteken = clean(body.kenteken, 20);
  if (needsKenteken && !kenteken) {
    return refuse(400, 'kenteken_required', t('api.vehicle'));
  }
  // The confirmation promises a call within one working day.
  if (needsTechnician && !phone) return refuse(400, 'phone_required', t('api.phoneTech'));
  const keyCode = clean(body.keyCode, 40);
  // A blade is cut on a code, never on a plate: without one the order cannot be made (owner's rule, src/lib/services.ts).
  if (items.some((i) => SERVICE_NEEDS[i.service].cut) && !keyCode) return refuse(400, 'keycode_required', t('api.keyCode'));

  /* ── fail closed without a payment provider ── */

  const mollieKey = getMollieKey();
  if (!mollieKey) {
    console.error('MOLLIE_API_KEY is not configured — refusing to create an order');
    return refuse(503, 'no_payment_provider', `${t('api.payOffline')} ${SITE_CONFIG.phone}`);
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.storage_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.storage_SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase is not configured — refusing checkout');
    return refuse(503, 'not_configured', callUs());
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const base = process.env.NEXT_PUBLIC_SITE_URL || SITE_CONFIG.domain;

  let createdId: string | null = null;
  try {
    let order: { id: string; order_number: string } | null = null;
    let error: { code?: string } | null = null;
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      ({ data: order, error } = await supabase
      .from('orders')
      .insert([
        {
          order_number: orderNumber(),
          status: 'pending',
          email,
          name,
          phone: phone ?? '', // the German table has no null here, and the field is optional
          street,
          postcode: postcode.toUpperCase().replace(/\s+/g, ''),
          city,
          // Only a shop with a choice of country has the column.
          ...(SHIP_COUNTRIES.length > 1 ? { country } : {}),
          kenteken,
          items,
          subtotal_inc: subtotal,
          shipping_cost: shipping,
          total_inc: totalInc,
          total_ex_vat: totalExVat,
          total_vat: Math.round((totalInc - totalExVat) * 100) / 100,
          /*
           * Which shop sold it, and at what VAT rate (migration 0081). The rate
           * is stored rather than inferred: when OSS registration moves German
           * orders to 19%, orders on either side of that day must keep the rate
           * they were actually charged, and total_ex_vat/total_vat above cannot
           * be reproduced later without it.
           */
          market: MARKET.id,
          vat_rate: VAT_RATE,
          needs_technician: needsTechnician,
          // A key code can cut a key for this car, so it stays in the CRM: never in mail, Slack or the logs.
          internal_note: [
            company && companyNote(company),
            byAppointment && 'Monteur buiten vast werkgebied: op afspraak. Klant bellen om een datum te plannen.',
            keyCode && `Sleutelcode: ${keyCode}`,
          ].filter(Boolean).join('\n') || null,
        },
      ])
      .select('id, order_number')
      .single());
      if (error?.code !== '23505') break; // only a duplicate order number is retried
    }

    if (error || !order) {
      console.error('Order insert failed:', error);
      return refuse(500, 'order_insert_failed', t('api.orderFailed'));
    }
    createdId = order.id;

    const payment = await fetch(MOLLIE_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mollieKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: { currency: 'EUR', value: totalInc.toFixed(2) },
        description: `${MARKET.brandName} ${order.order_number}`,
        // No method list: Mollie shows whatever is switched on in the profile. Asking for one that is
        // not active (e.g. creditcard before approval) made Mollie refuse the whole payment.
        locale: MARKET.ogLocale, // Mollie takes the same ll_CC form
        redirectUrl: `${base}/bedankt?order=${order.order_number}`,
        // Mollie refuses a webhook it cannot reach; locally the webhook is called by hand.
        ...(/localhost|127\.0\.0\.1/.test(base) ? {} : { webhookUrl: `${base}/api/checkout/webhook` }),
        metadata: { orderId: order.id, orderNumber: order.order_number },
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!payment.ok) {
      const reason = await payment.text();
      console.error('Mollie rejected the payment', reason);
      await supabase.from('orders').update({ status: 'cancelled' }).eq('id', order.id);
      // Mollie's own title (e.g. "Unauthorized request") helps whoever reads the error; no key or customer data in it.
      const title = (() => { try { const j = JSON.parse(reason); return [j.title, j.detail, j.field].filter(Boolean).join(' — '); } catch { return ''; } })();
      return refuse(502, 'payment_rejected', t('co.err.noPayment'), undefined, { mollie: title || undefined });
    }

    createdId = null; // a payment exists now: never cancel this order from here on
    const json = await payment.json();
    // The webhook also finds the order by metadata.orderId, so a failure here is logged, not fatal.
    const { error: idError } = await supabase
      .from('orders')
      .update({ mollie_payment_id: json.id })
      .eq('id', order.id);
    if (idError) console.error('Could not store Mollie payment id', order.id, idError);

    // The optional box: only a request, confirmed by mail. After the answer has gone out, and it never throws, so it cannot hold up or break an order.
    if (marketingConsentGiven(body.marketingConsent)) {
      const orderId = order.id;
      const from = proofIp(request.headers);
      after(() => requestOrderConsent(orderId, email, from));
    }

    return NextResponse.json({
      orderNumber: order.order_number,
      checkoutUrl: json._links?.checkout?.href,
    });
  } catch (err) {
    console.error('Checkout failed:', err);
    // No payment was started (or we never heard back): don't leave a pending order behind.
    if (createdId) await supabase.from('orders').update({ status: 'cancelled' }).eq('id', createdId).eq('status', 'pending').then(undefined, () => {});
    return refuse(500, 'failed', t('co.err.generic'));
  }
}
