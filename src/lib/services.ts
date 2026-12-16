/**
 * The services, and what each one needs from the customer.
 *
 * Deliberately in a module of its own, with no 'use client' directive.
 *
 * They live next to the basket by rights, but src/lib/cart.ts is a client
 * module, and everything a server route imports from a client module comes
 * back as a client *reference* rather than the value — so
 * `SERVICE_OPTIONS.includes(...)` in the checkout route threw
 * "w.includes is not a function" and every order failed with a 500. Both
 * sides import this file directly and get the real objects.
 */

import { MARKET } from '@/config/market';
import { t } from '@/i18n';

/**
 * What we do to the part before the customer gets it.
 *
 * A bare key is rarely what someone needs. Three things stand between the
 * article on the shelf and a key that opens a car, and each is work we do:
 *
 *   frezen      the blade is cut to the customer's sleutelcode (never from a kenteken)
 *   overzetten  the electronics move out of their old key into the new one
 *   programmeren the transponder is taught to the car — on the car itself
 *
 * In the buy box cutting and transfer are two tick boxes (two separate jobs);
 * underneath each basket line still carries one option, with 'cut_and_send'
 * for both. The technician does everything on location, so that one stays on
 * its own.
 */
export type ServiceOption = 'product_only' | 'cut_only' | 'send_in' | 'cut_and_send' | 'repair' | 'repair_and_cut' | 'mobile_tech';

/** Change a price here and every page, the basket and the order API follow. */
const CUT_PRICE = 19.95;
const REPAIR_PRICE = 49.95;

/**
 * Charged once per basket line, not per unit: one call-out or one parcel
 * covers every key on that line.
 *
 * PRICES TO CONFIRM WITH THE OFFICE. `send_in` and `mobile_tech` were already
 * in use; `cut_only` is new and set below what the transfer costs, because it
 * is the same postage with less work in the middle.
 */
export const SERVICE_SURCHARGE: Record<ServiceOption, number> = {
  product_only: 0,
  cut_only: CUT_PRICE,  // we cut the blade to the sleutelcode and post it
  send_in: 29.95,   // the customer posts the old key, we move its electronics into the new one
  cut_and_send: 49.9, // both: two separate jobs, so both prices
  repair: REPAIR_PRICE, // housings: the transfer is included, so never sold together with send_in
  repair_and_cut: Math.round((REPAIR_PRICE + CUT_PRICE) * 100) / 100,
  mobile_tech: 169, // technician comes out, cuts and programmes on location
};

export const SERVICE_LABEL: Record<ServiceOption, string> = {
  product_only: t('svc.product_only'),
  cut_only: t('svc.cut_only'),
  send_in: t('svc.send_in'),
  cut_and_send: t('svc.cut_and_send'),
  mobile_tech: t('svc.mobile_tech'),
  repair: t('svc.repair'),
  repair_and_cut: t('svc.repair_and_cut'),
};

/** One line on the buy box, under the label. */
export const SERVICE_DESCRIPTION: Record<ServiceOption, string> = {
  product_only: t('svc.product_only.d'),
  cut_only: t('svc.cut_only.d'),
  send_in: t('svc.send_in.d'),
  cut_and_send: t('svc.cut_and_send.d'),
  mobile_tech: t('svc.mobile_tech.d'),
  repair: t('svc.repair.d'),
  repair_and_cut: t('svc.repair_and_cut.d'),
};

/** Where a customer can choose either one: what the extra money buys. */
export const REPAIR_VS_TRANSFER = t('svc.repairVsTransfer');

/** What we have to ask for before this service can be carried out. */
/*
 * cut: we cut a blade for this service, so the customer must give the
 * sleutelcode. A kenteken is not a code and cannot become one (owner's rule,
 * confirmed 2026-11-10 and 2026-11-25); it only tells us the key profile.
 * The technician decodes the lock at the car, so mobile_tech needs no code.
 */
export const SERVICE_NEEDS: Record<ServiceOption, { kenteken: boolean; oldKey: boolean; cut: boolean }> = {
  product_only: { kenteken: false, oldKey: false, cut: false },
  cut_only: { kenteken: true, oldKey: false, cut: true },
  send_in: { kenteken: true, oldKey: true, cut: false },
  cut_and_send: { kenteken: true, oldKey: true, cut: true },
  repair: { kenteken: true, oldKey: true, cut: false },
  repair_and_cut: { kenteken: true, oldKey: true, cut: true },
  mobile_tech: { kenteken: true, oldKey: false, cut: false },
};

export const SERVICE_OPTIONS: ServiceOption[] = [
  'product_only',
  'cut_only',
  'send_in',
  'cut_and_send',
  'repair',
  'repair_and_cut',
  'mobile_tech',
];

/**
 * Which services are on offer for which kind of article.
 *
 * Offering all four everywhere would be worse than offering none: there is
 * nothing to transfer into a battery, nothing to programme on a blade, and a
 * customer who pays €169 for a technician to fit a rubber button pad has been
 * sold something we should not have listed.
 */
const SERVICES_BY_CATEGORY: Record<string, ServiceOption[]> = {
  afstandsbedieningen: ['product_only', 'cut_only', 'send_in', 'mobile_tech'],
  'smart-keys': ['product_only', 'send_in', 'mobile_tech'],
  behuizingen: ['product_only', 'cut_only', 'send_in', 'repair', 'repair_and_cut'],
  printplaten: ['product_only', 'send_in', 'mobile_tech'],
  transponders: ['product_only', 'mobile_tech'],
  'universal-remotes': ['product_only', 'mobile_tech'],
  noodsleutels: ['product_only', 'cut_only'],
  sleutelbaarden: ['product_only', 'cut_only'],
  'overige-sleutels': ['product_only', 'cut_only', 'send_in', 'mobile_tech'],
  /* The categories the 2026 catalogue rebuild introduced. */
  transpondersleutels: ['product_only', 'cut_only', 'send_in', 'mobile_tech'],
  'sleutels-zonder-chip': ['product_only', 'cut_only'],
  motorsleutels: ['product_only', 'cut_only'],
  // A house or cabinet key is cut, never programmed, and there is nothing in
  // it to transfer.
  woningsleutels: ['product_only', 'cut_only'],
};

/** The services this product can be bought with. Always at least the article. */
/** Cutting and transfer are per key; a technician call-out is one visit. */
export const serviceTotal = (s: ServiceOption, quantity: number) =>
  s === 'mobile_tech' ? SERVICE_SURCHARGE[s] : SERVICE_SURCHARGE[s] * quantity;

/** Keys people carry and their housings: the ones a second copy makes sense for. */
const SECOND_KEY = new Set(['afstandsbedieningen', 'smart-keys', 'transpondersleutels', 'noodsleutels', 'behuizingen']);
/** The words of the "take a second one" offer: a housing is not a key. */
export const secondNoun = (category: string | null | undefined) => (category === 'behuizingen'
  ? { title: t('pr.second.amount'), one: t('pr.second.oneShell'), two: t('pr.second.twoShells'), off: t('pr.second.offShell') }
  : { title: t('pr.second'), one: t('pr.second.one'), two: t('pr.second.two'), off: t('pr.second.off') });
export const sellsSecondKey = (category: string | null | undefined) => SECOND_KEY.has(category ?? '');

/**
 * 10% off every second key on a line (the same article with the same service).
 * Both travel in one parcel, so the postage of the second order pays for it.
 * Checked on 16 December 2026 against the purchase prices: at 10% no key is
 * sold at a loss, at 15% the first one is. Housings and emergency keys checked
 * the same day: two on one order always leave at least 5 euro.
 */
export const SECOND_KEY_PERCENT = 10;

/** What comes off a line, incl. btw. Used by the basket and by the order API, so both charge the same. */
/**
 * One loose cell out of a pack of ten (`<slug>--los`), offered beside a key.
 * Alone it does not pay for its own parcel, so a basket needs something else in it.
 */
export const LOOSE = '--los';
export const onlyLoose = (lines: { slug: string }[]) => lines.length > 0 && lines.every((l) => l.slug.endsWith(LOOSE));
export const LOOSE_REFUSAL = t('cart.looseAlone');

export const secondKeyDiscount = (category: string | null | undefined, unitPrice: number, quantity: number) =>
  sellsSecondKey(category) ? (Math.round(unitPrice * SECOND_KEY_PERCENT) / 100) * Math.floor(quantity / 2) : 0;

/**
 * Whether "2 sleutels" may be shown and sold for this article. An article that is
 * itself a set of keys is not "1 sleutel", and with one left there is no second.
 * `stock` null means not tracked.
 */
export const offersSecondKey = (category: string | null | undefined, title: string, stock: number | null) =>
  sellsSecondKey(category) && !/\bset\b|\d\s*(?:stück|stck|stuks)|\d+\s*\+\s*\d+\s+gratis|\der[\s-]+pack/i.test(title) && (stock == null || stock >= 2);

export function servicesFor(category: string | null | undefined): ServiceOption[] {
  const all = SERVICES_BY_CATEGORY[category ?? ''] ?? ['product_only'];
  /*
   * Drop what this market cannot carry out. Done here rather than in each
   * caller because this is the one chokepoint every path goes through — the
   * buy box, the cards, the cart AND the server-side check in
   * api/checkout/route.ts. A filter in the UI alone would still let a crafted
   * request buy a technician visit to Hamburg.
   */
  const list = MARKET.unavailableServices.length
    ? all.filter((o) => !MARKET.unavailableServices.includes(o))
    : all;
  // Cutting and transfer are two separate jobs; where both exist, both together can be ordered.
  return list.includes('cut_only') && list.includes('send_in') ? [...list, 'cut_and_send'] : list;
}
