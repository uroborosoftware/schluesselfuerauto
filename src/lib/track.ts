'use client';

import { isAnalyticsHost } from '@/lib/consent';
import { MARKET } from '@/config/market';

/**
 * One way to report what a visitor does: GA4 (through gtag, so Consent Mode
 * decides what is stored) and Microsoft Clarity (event + tag, so a recording
 * can be found by what happened in it). Nothing leaves a dev or demo host.
 *
 * GA4 e-commerce names on purpose (view_item, add_to_cart, begin_checkout …):
 * GA4 builds its purchase funnel and Google Ads its shopping reports from them.
 */
export type TrackItem = {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  price?: number | null;
  quantity?: number;
  item_variant?: string;
};

type Params = Record<string, unknown> & { items?: TrackItem[]; value?: number; currency?: string };

// localStorage.as24_track_debug = '1' prints every event to the console on any host, and sends nothing.
const debug = () => { try { return localStorage.getItem('as24_track_debug') === '1'; } catch { return false; } };

export function track(event: string, params: Params = {}): void {
  if (typeof window === 'undefined') return;
  const body = params.items ? { currency: 'EUR', ...params } : params;
  if (debug()) { console.info('[track]', event, body); return; }
  if (!isAnalyticsHost()) return;
  if (MARKET.gtmId) {
    // GTM's standard GA4 e-commerce shape; the null push clears the previous event's items.
    window.dataLayer = window.dataLayer || [];
    if (params.items) window.dataLayer.push({ ecommerce: null });
    const { items, value, currency, ...rest } = body as Params;
    window.dataLayer.push(params.items ? { event, ...rest, ecommerce: { items, value, currency } } : { event, ...body });
    return;
  }
  window.gtag?.('event', event, body);
  window.clarity?.('event', event);
}

/**
 * A Google Ads conversion (e.g. Purchase). Separate from track() above: Ads
 * conversions use send_to + a conversion label, not the GA4 event schema.
 */
export function trackAdsConversion(sendTo: string, value: number, transactionId: string): void {
  if (typeof window === 'undefined') return;
  if (debug()) { console.info('[track] ads-conversion', sendTo, value, transactionId); return; }
  // Under GTM the Ads conversion is a tag fired by the `purchase` event, in that market's own Ads account.
  if (!isAnalyticsHost() || MARKET.gtmId) return;
  window.gtag?.('event', 'conversion', {
    send_to: sendTo,
    value,
    currency: 'EUR',
    transaction_id: transactionId,
  });
}

/** A Clarity tag on this session (e.g. step=checkout), to filter recordings. */
export function tagSession(key: string, value: string | number): void {
  if (!isAnalyticsHost()) return;
  window.clarity?.('set', key, String(value));
}
