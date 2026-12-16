import { MARKET, slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { categoryLabel, getProducts, type CatalogProduct } from '@/lib/catalog';
import { isConsumerProduct } from '@/lib/focus';
import { SHIP_COUNTRIES, shippingFor } from '@/lib/money';
import { bladeProfile, makerPartNumber, replacesNumber } from '@/lib/partNumbers';
import type { ShopProduct } from '@/lib/shopCatalog';

/*
 * The Google Shopping feed (Google Merchant Center, and any tool that reads
 * the Google format, e.g. Channable for Marktplaats Admarkt), built from plain
 * data so scripts/check-google-feed.mts can test it without a server.
 *
 * What the data rules say, and what we do about it (checked against Google's
 * product data specification on 2026-11-12):
 *
 *  - id: unique per product, at most 50 characters, stable over time. The
 *    catalogue's `id` is the supplier's article number, and the supplier gives
 *    several variants of one part the same number (five Mercedes HU64 emergency
 *    keys are all "64HU"). So `id` is NOT unique; see feedId().
 *  - brand: the brand of whoever actually made the part, never the shop's name
 *    (that is only allowed for a shop that makes the product or sells it as its
 *    own private label, and we do neither). A part with no known maker gets no
 *    brand at all: Google says "when in doubt don't provide a brand".
 *  - gtin: never sent, these parts have none.
 *  - mpn: only the maker's own model number (Xhorse XKHO02EN). Our article number
 *    is not a manufacturer-assigned one ("don't use a value you've created"), and
 *    the car maker's number belongs to the original part, not to ours.
 *  - title / description: the number the part replaces and the blade profile, because
 *    people search on them and Google matches on the title.
 *  - identifier_exists: "no" only for parts with no brand and no identifier, where we
 *    are certain there is nothing to submit. For a part with a known maker we do not
 *    claim that: the maker probably has a part number we simply do not hold, so the
 *    field is left out and Google may warn, which is the truth.
 */

export type ShopFeedProduct = Pick<
  ShopProduct,
  | 'id' | 'slug' | 'urlSlug' | 'titleNl' | 'descriptionNl' | 'category' | 'makes' | 'manufacturer'
  | 'price' | 'image' | 'images' | 'cleanPhoto' | 'articleCode' | 'supplierCode' | 'blade'
>;

export interface FeedItem {
  id: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  additionalImageLinks: string[];
  price: string;
  brand: string | null;
  mpn: string | null;
  identifierExists: 'no' | null;
  productType: string | null;
  customLabel0: string | null;
  customLabel1: string | null;
  /** One price per country the shop ships to. */
  shipping: { country: string; price: string }[];
}

/** Why a product is not in the feed. Counted by the check script. */
export type SkipReason = 'no-price' | 'no-photo' | 'not-consumer' | 'photo-not-clean';

export const MAX_ID_LENGTH = 50;

const DE = MARKET.id === 'de';
const REPLACES_WORD = DE ? 'ersetzt' : 'vervangt';

const CATEGORY_NAME: Record<string, string> = {
  afstandsbedieningen: 'Autosleutels met afstandsbediening',
  behuizingen: 'Sleutelbehuizingen',
  transpondersleutels: 'Transpondersleutels',
  'smart-keys': 'Smart keys',
  'sleutels-zonder-chip': 'Sleutels zonder chip',
  printplaten: 'Printplaten',
  batterijen: 'Batterijen',
  noodsleutels: 'Noodsleutels',
  transponders: 'Transponders',
  sleutelbaarden: 'Sleutelbaarden',
  'universal-remotes': 'Universele afstandsbedieningen',
  motorsleutels: 'Motorsleutels',
  woningsleutels: 'Woningsleutels',
  accessoires: 'Accessoires',
  sloten: 'Sloten',
};

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const abs = (path: string) => (path.startsWith('http') ? path : `${SITE_CONFIG.origin}${path}`);

/** FNV-1a over the slug, 6 base-36 characters: short, deterministic, no dependency. */
function shortHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(6, '0').slice(-6);
}

/**
 * The catalogue ids that more than one product carries.
 *
 * Computed over the WHOLE catalogue, not over what is in the feed today: a
 * product's id must not change because its twin went out of stock for a week.
 */
export function ambiguousIds(all: Pick<CatalogProduct, 'id'>[] = getProducts('all')): Set<string> {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const { id } of all) {
    if (seen.has(id)) dup.add(id);
    seen.add(id);
  }
  return dup;
}

/**
 * The feed id. A supplier article number that only one product carries stays
 * as it is, so nothing already known to Merchant Center changes. One that
 * several products share gets a suffix made from the product's own slug (the
 * internal key, unique and permanent), so each of them is distinct and stays so.
 */
export function feedId(p: Pick<ShopFeedProduct, 'id' | 'slug'>, ambiguous: Set<string>): string {
  const base = (p.id ?? '').trim();
  if (base && !ambiguous.has(base)) return base.slice(0, MAX_ID_LENGTH);
  const suffix = `-${shortHash(p.slug)}`;
  return `${base.slice(0, MAX_ID_LENGTH - suffix.length)}${suffix}`;
}

/** Null when the product belongs in the feed; otherwise the reason it does not. */
export function skipReason(p: ShopFeedProduct): SkipReason | null {
  if (!p.price) return 'no-price';
  if (!p.image) return 'no-photo';
  // Google rejects photos with a logo or watermark; the catalogue marks those.
  if (p.cleanPhoto === false) return 'photo-not-clean';
  if (!isConsumerProduct(p)) return 'not-consumer';
  return null;
}

/**
 * "… – 434 MHz (14R1VV)" → "… – 434 MHz – vervangt 1J0959753AH – HU66 (14R1VV)".
 * At 150 characters something has to go: the replaced number is worth more to a searcher than
 * the frequency and chip (both are in the description), the blade is left off when it does not fit.
 */
function feedTitle(p: ShopFeedProduct): string {
  const code = p.titleNl.match(/\s*\([^()]*\)$/)?.[0] ?? '';
  let title = p.titleNl.slice(0, p.titleNl.length - code.length);
  const fits = (extra: string) => title.length + extra.length + code.length <= 150;

  const original = replacesNumber(p);
  if (original && !title.includes(original)) {
    const extra = ` – ${REPLACES_WORD} ${original}`;
    if (!fits(extra)) title = title.replace(/( – (\d+ MHz|ID\w+))+$/, '');
    if (fits(extra)) title += extra;
  }
  const blade = bladeProfile(p);
  if (blade && !title.includes(blade) && fits(` – ${blade}`)) title += ` – ${blade}`;
  return `${title}${code}`.slice(0, 150);
}

function feedDescription(p: ShopFeedProduct): string {
  const text = plain(p.descriptionNl);
  const original = replacesNumber(p);
  const blade = bladeProfile(p);
  return [
    original && (DE
      ? `Ersetzt Teilenummer ${original}. Kein Originalteil des Fahrzeugherstellers.`
      : `Vervangt onderdeelnummer ${original}. Dit is geen origineel onderdeel van de autofabrikant.`),
    blade && !text.includes(blade) && `${DE ? 'Schlüsselbart' : 'Sleutelbaard'}: ${blade}.`,
    text,
  ].filter(Boolean).join(' ').slice(0, 5000);
}

export function feedItem(p: ShopFeedProduct, ambiguous: Set<string>): FeedItem {
  const price = p.price!;
  const brand = p.manufacturer?.trim() || null;
  return {
    id: feedId(p, ambiguous),
    title: feedTitle(p),
    description: feedDescription(p),
    link: `${SITE_CONFIG.domain}/${slug('product')}/${p.urlSlug}`,
    imageLink: abs(p.image!),
    additionalImageLinks: p.images.filter((u) => u !== p.image).slice(0, 10).map(abs),
    price: `${price.toFixed(2)} EUR`,
    brand,
    mpn: makerPartNumber(p),
    identifierExists: brand ? null : 'no',
    productType: p.category ? (DE ? categoryLabel(p.category) : CATEGORY_NAME[p.category] ?? p.category) : null,
    customLabel0: p.category,
    customLabel1: p.makes[0] ?? null,
    shipping: SHIP_COUNTRIES.map((country) => ({ country, price: `${shippingFor(price, country).toFixed(2)} EUR` })),
  };
}

export interface FeedResult {
  items: FeedItem[];
  skipped: Record<SkipReason, number>;
}

export function buildFeed(products: ShopFeedProduct[], ambiguous: Set<string> = ambiguousIds()): FeedResult {
  const skipped: Record<SkipReason, number> = { 'no-price': 0, 'no-photo': 0, 'not-consumer': 0, 'photo-not-clean': 0 };
  const items: FeedItem[] = [];
  for (const p of products) {
    const why = skipReason(p);
    if (why) skipped[why] += 1;
    else items.push(feedItem(p, ambiguous));
  }
  return { items, skipped };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tag = (name: string, value: string | null | undefined) =>
  value === null || value === undefined || value === '' ? '' : `<g:${name}>${esc(value)}</g:${name}>`;

export function renderItem(i: FeedItem): string {
  return [
    '<item>',
    tag('id', i.id),
    `<title>${esc(i.title)}</title>`,
    `<description>${esc(i.description)}</description>`,
    `<link>${esc(i.link)}</link>`,
    tag('image_link', i.imageLink),
    ...i.additionalImageLinks.map((u) => tag('additional_image_link', u)),
    tag('availability', 'in_stock'),
    tag('price', i.price),
    tag('condition', 'new'),
    tag('brand', i.brand),
    tag('mpn', i.mpn),
    tag('identifier_exists', i.identifierExists),
    tag('product_type', i.productType),
    tag('custom_label_0', i.customLabel0),
    tag('custom_label_1', i.customLabel1),
    ...i.shipping.map((c) => `<g:shipping><g:country>${c.country}</g:country><g:price>${c.price}</g:price></g:shipping>`),
    '</item>',
  ].join('');
}

export function renderFeed(items: FeedItem[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${esc(SITE_CONFIG.name)} ${DE ? 'Shop' : 'Webshop'}</title><link>${esc(SITE_CONFIG.domain)}</link><description>${DE ? 'Autoschlüssel, Gehäuse und Ersatzteile' : 'Autosleutels, behuizingen en onderdelen'}</description>
${items.map(renderItem).join('\n')}
</channel></rss>`;
}
