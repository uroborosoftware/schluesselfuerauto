/**
 * Fresh A-Key stock in src/data/akey-catalog-raw.json, without a full re-scrape.
 *
 *   node scripts/refresh-akey-stock.mjs <akey_full_catalog.csv> [--force]
 *
 * Only stockLabel and availability change; prices, text and photos stay as scraped. The exception is
 * src/data/akey-links.json: products A-Key now sells under another code take that page's price too. Joins on the page slug
 * first and the article number second, because A-Key renames its pages. An article found by neither is no
 * longer sold by A-Key, so it is sold out here. A row whose stock could not be read keeps its old value.
 * Products that must stay closed whatever A-Key has: src/data/keep-hidden.json (read by build-catalog.mjs).
 */
import { readFileSync, writeFileSync } from 'fs';
import XLSX from 'xlsx';

const RAW = 'src/data/akey-catalog-raw.json';
const [csv, flag] = process.argv.slice(2);
if (!csv) { console.error('Usage: node scripts/refresh-akey-stock.mjs <akey_full_catalog.csv> [--force]'); process.exit(1); }

const book = XLSX.read(readFileSync(csv, 'utf8').replace(/^﻿/, ''), { type: 'string', raw: true });
const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', raw: false });
if (rows.length < 3000) { console.error(`Only ${rows.length} rows: not a full A-Key catalogue.`); process.exit(1); }

const readAt = rows.map((r) => r.fetched_at).sort()[0];
const days = (Date.now() - Date.parse(readAt)) / 864e5;
if (!(days <= 2) && flag !== '--force') { console.error(`A-Key data from ${readAt} is older than two days.`); process.exit(1); }

const code = (c) => String(c ?? '').replace(/\s+/g, '').toUpperCase();
const bySlug = new Map(rows.map((r) => [r.url.replace(/\/+$/, '').split('/').at(-1).toLowerCase(), r]));
const byCode = Map.groupBy(rows.filter((r) => code(r.akey_sku)), (r) => code(r.akey_sku));

const links = JSON.parse(readFileSync('src/data/akey-links.json', 'utf8')).products;

const store = JSON.parse(readFileSync(RAW, 'utf8'));
const count = { slug: 0, code: 0, linked: 0, gone: 0, unread: 0 };
for (const [slug, p] of Object.entries(store.products)) {
  const link = links[slug.toLowerCase()];
  let row = bySlug.get(link?.page ?? slug.toLowerCase());
  if (link) {
    // No price, no sale: a linked product is never sold at the purchase price of its old code.
    if (row && !Number(row.akey_price_gross)) row = undefined;
    if (row) { count.linked++; p.price = Number(row.akey_price_gross); }
  } else if (row) count.slug++;
  else {
    // One number on two pages with different stock says nothing certain: treated as unread.
    const same = byCode.get(code(p.articleNumber)) ?? [];
    if (same.length) { count.code++; row = same.every((r) => r.in_stock === same[0].in_stock) ? same[0] : { in_stock: '' }; }
  }
  if (!row) { count.gone++; p.stockLabel = 'Nicht mehr im Sortiment'; p.availability = 'OutOfStock'; continue; }
  if (!row.in_stock || !row.availability_text) { count.unread++; continue; }
  p.stockLabel = row.availability_text;
  p.availability = row.in_stock === 'yes' ? 'InStock' : 'OutOfStock';
}
store.stockReadAt = readAt;
writeFileSync(RAW, JSON.stringify(store, null, 1));
console.log(`A-Key stock of ${readAt}:`, count);
