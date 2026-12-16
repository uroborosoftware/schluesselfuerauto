'use client';

import { SHIP_COUNTRIES, shippingFor, VAT_RATE, type ShipCountry } from './money';

/**
 * Shopping basket.
 *
 * Client-side only, kept in localStorage. Deliberately stores an id, a
 * quantity and a service choice — never a price. Prices are recomputed from
 * the catalogue on every render so a basket left open for a week cannot pay
 * yesterday's price, and a tampered localStorage cannot change what is
 * charged. The server recalculates again before creating an order.
 */

export const CART_KEY = 'as24_cart_v1';
export const CART_EVENT = 'as24:cart-changed';
/** Any buy button on the product page: opens the panel where the choices are made (BuyPanel). */
export const BUY_EVENT = 'as24:buy';

/*
 * The service definitions live in ./services, which has no 'use client'
 * directive — the checkout route and the CRM are server code and need the
 * real values, not client references. Re-exported here so basket code can
 * keep importing everything from one place.
 */
export type { ServiceOption } from './services';
export {
  SERVICE_SURCHARGE,
  SERVICE_LABEL,
  SERVICE_DESCRIPTION,
  SERVICE_NEEDS,
  SERVICE_OPTIONS,
  servicesFor,
  serviceTotal,
  secondKeyDiscount,
  sellsSecondKey,
  SECOND_KEY_PERCENT,
  onlyLoose,
  LOOSE_REFUSAL,
} from './services';

import { SERVICE_OPTIONS, secondKeyDiscount, serviceTotal } from './services';
import { track } from './track';
import type { ServiceOption } from './services';

export interface CartLine {
  slug: string;
  quantity: number;
  service: ServiceOption;
}

export function readCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l) => l && typeof l.slug === 'string')
      .map((l) => ({
        slug: l.slug,
        quantity: Math.min(20, Math.max(1, Number(l.quantity) || 1)),
        service: SERVICE_OPTIONS.includes(l.service) ? l.service : 'product_only',
      }));
  } catch {
    return [];
  }
}

/**
 * Drop lines for products the shop no longer sells (or whose key changed), so
 * the badge in the header — which counts what is stored — matches the basket.
 */
export function pruneCart(known: (slug: string) => boolean): void {
  const lines = readCart();
  const kept = lines.filter((l) => known(l.slug));
  if (kept.length !== lines.length) persist(kept);
}

/**
 * Cap each product at what is in stock, across all its lines. The order API
 * refuses a basket that asks for more than there is, and a customer who only
 * hears that after filling in the whole checkout form does not try again.
 * Untracked (null) and sold-out products are left alone: a sold-out line is
 * shown as such in the basket rather than silently removed.
 */
export function clampCart(stockOf: (slug: string) => number | null | undefined): void {
  const lines = readCart();
  const left = new Map<string, number>();
  const kept: CartLine[] = [];
  let changed = false;
  for (const l of lines) {
    const stock = stockOf(l.slug);
    if (stock == null || stock < 1) { kept.push(l); continue; }
    const room = left.get(l.slug) ?? stock;
    const quantity = Math.min(l.quantity, room);
    left.set(l.slug, room - quantity);
    if (quantity !== l.quantity) changed = true;
    if (quantity > 0) kept.push({ ...l, quantity });
  }
  if (changed) persist(kept);
}

function persist(lines: CartLine[]): void {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  } catch {
    // Private mode — the basket still works for this page view.
  }
  window.dispatchEvent(new CustomEvent(CART_EVENT));
}

/** `meta` is only for analytics: what GA4 shows as the item's name and value. */
export function addToCart(slug: string, service: ServiceOption = 'product_only', meta?: { name?: string; price?: number | null; category?: string; brand?: string }, quantity = 1): void {
  track('add_to_cart', {
    value: meta?.price ?? undefined,
    items: [{ item_id: slug, item_name: meta?.name ?? slug, price: meta?.price, item_category: meta?.category, item_brand: meta?.brand, item_variant: service, quantity }],
  });
  const lines = readCart();
  // Same product with a different service is a separate line: one customer may
  // want two shells, one fitted and one to post.
  const existing = lines.find((l) => l.slug === slug && l.service === service);
  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else lines.push({ slug, quantity, service });
  persist(lines);
}

/** What is chosen in the buy panel, beyond the article itself. */
export interface Bundle {
  service: ServiceOption;
  quantity: number;
  /** Articles added to the key: battery, pouch. One of each. */
  extras: Extra[];
}
export interface Extra { slug: string; title: string; price: number; image: string; category: string }

/** The price of the whole choice, the way priceCart adds the same lines up. */
export const bundlePrice = (price: number, b: Bundle, category: string) =>
  Math.round((price * b.quantity - secondKeyDiscount(category, price, b.quantity) + serviceTotal(b.service, b.quantity) + b.extras.reduce((s, x) => s + x.price, 0)) * 100) / 100;

export function addBundle(slug: string, b: Bundle, meta: { name: string; price: number; category?: string; brand?: string }): void {
  addToCart(slug, b.service, meta, b.quantity);
  for (const x of b.extras) addToCart(x.slug, 'product_only', { name: x.title, price: x.price, category: x.category });
}

/** Takes the same amounts out again; anything else already in the basket stays. */
export function removeBundle(slug: string, b: Bundle): void {
  const take = (s: string, service: ServiceOption, n: number) => {
    const line = readCart().find((l) => l.slug === s && l.service === service);
    if (line) setQuantity(s, service, line.quantity - n);
  };
  take(slug, b.service, b.quantity);
  for (const x of b.extras) take(x.slug, 'product_only', 1);
}

export function setQuantity(slug: string, service: ServiceOption, quantity: number): void {
  const lines = readCart()
    .map((l) => (l.slug === slug && l.service === service ? { ...l, quantity } : l))
    .filter((l) => l.quantity > 0);
  persist(lines);
}

export function removeLine(slug: string, service: ServiceOption): void {
  track('remove_from_cart', { items: [{ item_id: slug, item_name: slug, item_variant: service }] });
  persist(readCart().filter((l) => !(l.slug === slug && l.service === service)));
}

/** An unfinished order back in the basket, in place of what is there (src/app/bestelling/…/hervatten). */
export const restoreCart = (lines: CartLine[]): void => persist(lines);

export function clearCart(): void {
  persist([]);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.quantity, 0);
}

/* ── totals ───────────────────────────────────────────────────────────── */

export interface PricedLine extends CartLine {
  title: string;
  unitPrice: number;      // incl. VAT, product only
  serviceSurcharge: number;
  discount: number;       // incl. VAT, already taken off lineTotal
  lineTotal: number;      // incl. VAT
  image: string | null;
  requiresProgramming: boolean;
}

export interface CartTotals {
  lines: PricedLine[];
  subtotalInc: number;
  /** What the customer saves; already taken off subtotalInc. */
  discountInc: number;
  shipping: number;
  totalInc: number;
  totalVat: number;
  totalExVat: number;
}

type Lookup = (slug: string) => {
  titleNl: string;
  /** The shop price incl. btw, overrides applied (getShopProducts). */
  price: number | null;
  image: string | null;
  category: string | null;
} | undefined;

const PROGRAMMED_CATEGORIES = new Set([
  'afstandsbedieningen',
  'smart-keys',
  'transponders',
  'transpondersleutels',
  'printplaten',
  'universal-remotes',
]);

/**
 * Prices the basket. Pure, and used by both the cart page and the order API so
 * the number the customer sees is the number the server charges. `coupon` is
 * taken off at the end: free shipping is decided on the amount before it.
 */
export function priceCart(lines: CartLine[], lookup: Lookup, country: ShipCountry = SHIP_COUNTRIES[0], coupon = 0): CartTotals {
  const priced: PricedLine[] = [];

  for (const line of lines) {
    const p = lookup(line.slug);
    if (!p) continue; // product withdrawn since it was added
    const unitPrice = p.price;
    if (unitPrice == null) continue;

    const surcharge = serviceTotal(line.service, line.quantity);
    const discount = secondKeyDiscount(p.category, unitPrice, line.quantity);
    priced.push({
      ...line,
      title: p.titleNl,
      unitPrice,
      serviceSurcharge: surcharge,
      discount,
      // The service is charged once per line, not per unit: one call-out
      // covers every key in that line.
      lineTotal: Math.round((unitPrice * line.quantity - discount + surcharge) * 100) / 100,
      image: p.image,
      requiresProgramming: PROGRAMMED_CATEGORIES.has(p.category ?? ''),
    });
  }

  const subtotalInc = Math.round(priced.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;
  const shipping = priced.length ? shippingFor(subtotalInc, country) : 0;
  const totalInc = Math.round((subtotalInc + shipping - coupon) * 100) / 100;
  const totalExVat = Math.round((totalInc / (1 + VAT_RATE)) * 100) / 100;

  return {
    lines: priced,
    subtotalInc,
    discountInc: Math.round(priced.reduce((s, l) => s + l.discount, 0) * 100) / 100,
    shipping,
    totalInc,
    totalVat: Math.round((totalInc - totalExVat) * 100) / 100,
    totalExVat,
  };
}
