// ============================================================
// SITE CONFIG — Autosleutel Expert
// Update with real business data before launch
// ============================================================

import { MARKET, SITE_ORIGINS } from './market';

export const SITE_CONFIG = {
  name: MARKET.brandName, // 'Autosleutel24' on nl, 'Schlüssel für Auto' on de
  fullName: 'CarKey24', // legal entity for Mollie verification; switch back to Autosleutel24 after
  tagline: 'Mobiele Sleutelprogrammering — Alle Merken',
  // The shop runs on its own domain; set NEXT_PUBLIC_SITE_URL once it is chosen.
  /** Scheme + host only, for absolute links to files that already carry the base path (photos). */
  get origin(): string { try { return new URL(this.domain).origin; } catch { return this.domain; } },
  // Trimmed, https:// added, no trailing slash: a stray space or '/' made Mollie reject redirect and webhook URLs.
  domain: ((u) => (u && !/^https?:\/\//.test(u) ? `https://${u}` : u) || (MARKET.id === 'de' ? SITE_ORIGINS.de : 'http://localhost:3000'))((process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '')),

  // Per market — the German shop answers on its own address (src/config/market.ts).
  phone: MARKET.phone,
  phoneTel: MARKET.phoneTel,
  whatsapp: MARKET.whatsapp,
  email: MARKET.email,
  /**
   * One address per job, so the inbox can sort them. All are aliases of the
   * same mailbox per market. MAIL_FROM overrides `orders` as the sender.
   */
  mail: MARKET.id === 'de'
    ? { orders: 'bestellung@schluesselfuerauto.de', office: MARKET.email, support: MARKET.email, leads: MARKET.email }
    : {
        /** Order mail is sent from here. */
        orders: 'bestellingen@autosleutel24.nl',
        /** The office's "order paid" alert and withdrawals go here. */
        office: 'bestellingen@autosleutel24.nl',
        /** Where a customer's reply to any shop e-mail lands. */
        support: 'klantenservice@autosleutel24.nl',
        /** New enquiries from the site, such as price requests. */
        leads: 'contact@autosleutel24.nl',
      },

  // CarKey24's registered address: seller identity (art. 3:15d BW / §5 DDG) and
  // the returns address. Not a shop. Matches the base city on the real Google
  // Business Profile — "Midden-Nederland" isn't a real place Google can match
  // NAP data against, and a mismatch works against local ranking, not for it.
  // The German market keeps this same address: there is no German establishment,
  // which is exactly why the Widerrufsbelehrung must say returns travel to NL.
  address: MARKET.address,
  // Service area: 75km radius centred on Bussum/Gooi HQ
  geo: { lat: '52.2740', lng: '5.1611' },
  serviceArea: {
    lat: '52.2740',
    lng: '5.1611',
    radiusMeters: '75000', // 75km serving area around Bussum HQ
  },
  serviceAreaString: 'Utrecht, Amsterdam, Den Haag, Rotterdam, Alkmaar en Midden-Nederland',

  prices: {
    unlock: '149',
    transponder: '149',
    remote: '220',
    smartKey: '249',
    allKeysLost: '299',
    casing: '35',
    ignition: '299',
    exVatDisclaimer: 'excl. btw',
  },

  hours: 'Maandag t/m Zondag 00:00–24:00',
  hoursShort: '24/7 Beschikbaar',
  responseTime: '30-60 minuten',

  kvk: '42155437',
  /** Btw-identificatienummer, given by the owner on 2026-11-25. Printed on invoices, footer, contact page and terms (art. 3:15d BW). */
  btw: 'NL005540539B12',
  /*
   * VERIFY BEFORE INVOICING — same placeholder problem as kvk/btw above. A
   * factuur with someone else's bank account on it is a mistake, not just a
   * blank field. Replace with the real account before this is used to bill
   * anyone; the invoice form lets each factuur override it anyway.
   */
  iban: 'NL00BANK0123456789',
  rating: '5.0',
  reviewCount: '10', // actual Google review count — update as it grows

  social: {
    facebook: 'https://www.facebook.com/autosleutel24utrecht',
    instagram: 'https://www.instagram.com/autosleutel24',
    google: 'https://share.google/mpottPPXn3SbSYThD', // Linked to official GBP
    marktplaats: 'https://www.marktplaats.nl/u/autosleutel24/60076348/',
  },

  // Vercel Blob storage domain for uploaded lead photos (see /f/:filename* rewrite in next.config.ts)
  blobStorageDomain: 'https://omqnxprotjfbyqqq.public.blob.vercel-storage.com',
} as const;

export const WHATSAPP_URL = `https://wa.me/${SITE_CONFIG.whatsapp}`;

/**
 * Whether the btw number is at least in the shape the Belastingdienst issues.
 *
 * Pages that print it check this first, so a placeholder can never end up on
 * an invoice or in the terms.
 */
export function isBtwConfigured(): boolean {
  return /^NL\d{9}B\d{2}$/.test(SITE_CONFIG.btw ?? '');
}

/** Whether search engines may index the shop. Open since 22-10-2026; SHOP_INDEXABLE=0 in Vercel closes it again. */
export const SHOP_INDEXABLE = process.env.SHOP_INDEXABLE !== '0';

/**
 * German build: only the production host may be indexed. A preview or
 * workers.dev deployment is the same build, so the host decides at request time (robots.ts here,
 * an X-Robots-Tag header in next.config.ts). The Dutch build is served through the main site's
 * rewrite and sees its own deployment host, so it is never gated this way.
 */
export const isIndexableHost = (host: string | null): boolean =>
  MARKET.id !== 'de' || host?.split(':')[0].toLowerCase() === new URL(SITE_ORIGINS.de).hostname;

/**
 * Reviews from anyone, not only buyers, while the shop has none yet. They are
 * labelled "Niet geverifieerd" and go online only after the office approves
 * them. Set SHOP_OPEN_REVIEWS=0 in Vercel to go back to buyers only.
 */
export const OPEN_REVIEWS = process.env.SHOP_OPEN_REVIEWS !== '0';
