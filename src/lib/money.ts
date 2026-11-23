/*
 * Kept free of the catalogue on purpose: a client component that imported
 * formatPrice from '@/lib/catalog' pulled the whole catalogue JSON — supplier
 * slugs, raw descriptions, purchase prices — into the browser bundle.
 */

import { MARKET } from '@/config/market';

/**
 * Shipping, VAT and price formatting differ per market, so they are read from
 * the active market rather than fixed here. The Dutch values are unchanged:
 * €4,99, free from €25 (the office's rule, October 2026) — matching the market
 * reference rather than undercutting or trailing it.
 *
 * These stay plain exported constants rather than becoming function calls: 19
 * modules import them by name and catalog.ts re-exports them, and a build
 * serves exactly one market, so there is nothing to thread through.
 */
export const SHIPPING_COST = MARKET.shippingCost;
export const FREE_SHIPPING_FROM = MARKET.freeShippingFrom;

export function shippingFor(basketTotal: number): number {
  return basketTotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
}

export function formatPrice(value: number | null): string {
  return MARKET.formatPrice(value);
}

export const VAT_RATE = MARKET.vatRate;
