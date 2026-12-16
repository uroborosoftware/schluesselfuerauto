// node scripts/check-dutch-leaks.mjs [baseUrl] [maxProducts]
//
// Crawls a running German build and reports every page whose visible text,
// <title>, meta description, alt or aria-label still contains Dutch. Exit 1 on
// any hit, so it can gate a deploy. Start the build first:
//   npm run build && npx cross-env NEXT_PUBLIC_MARKET=de next start -p 3142
//
// shortcut: word list, not language detection; extend DUTCH when a leak slips past.

const BASE = (process.argv[2] ?? 'http://localhost:3142').replace(/\/$/, '');
const MAX_PRODUCTS = Number(process.argv[3] ?? 60);

// Words that are Dutch and not German. "en", "op", "van" are left out: they
// occur in German brand names and model codes.
const DUTCH = [
  'een', 'het', 'uw', 'wij', 'onze', 'voor', 'niet', 'naar', 'ook', 'bij', 'zijn', 'wordt', 'worden',
  'deze', 'dit', 'maar', 'kunt', 'hebt', 'heeft', 'zonder', 'binnen', 'werkdagen', 'bedenktijd',
  'sleutel', 'sleutels', 'autosleutel', 'autosleutels', 'bekijk', 'bestel', 'bestelling',
  'verzending', 'verzonden', 'winkelmand', 'zoeken', 'afrekenen', 'merken', 'behuizing', 'behuizingen',
  'afstandsbediening', 'afstandsbedieningen', 'levering', 'geleverd', 'klantenservice', 'veelgestelde',
  'vragen', 'betaalmethoden', 'aanbiedingen', 'frezen', 'gefreesd', 'inleren', 'batterij', 'batterijen',
  'prijs', 'prijzen', 'btw', 'gratis verzending', 'meer', 'alleen', 'altijd', 'hoe', 'wat', 'waar',
  'openen', 'sluiten', 'gegevens', 'hulp', 'bel', 'factuur', 'reparatie', 'repareren', 'korting', 'bedrijf', 'zakelijk', 'vervoerder',
];
const RE = new RegExp(`(?<![\\p{L}\\d-])(${DUTCH.join('|')})(?![\\p{L}\\d-])`, 'giu');

function visibleText(html) {
  const attrs = [...html.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]*)"/g)].map((m) => m[1]);
  const meta = [...html.matchAll(/<meta[^>]+(?:name|property)="(?:description|og:title|og:description)"[^>]+content="([^"]*)"/g)].map((m) => m[1]);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const body = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  return [title, ...meta, ...attrs, body].join(' \n ')
    .replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
}

async function get(url) {
  const r = await fetch(url, { redirect: 'follow' });
  return { status: r.status, text: await r.text() };
}

const sitemap = (await get(`${BASE}/sitemap.xml`)).text;
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const products = locs.filter((p) => p.startsWith('/produkt/') || p.startsWith('/product/'));
const step = Math.max(1, Math.floor(products.length / MAX_PRODUCTS));
const pages = [
  ...locs.filter((p) => !products.includes(p)),
  ...products.filter((_, i) => i % step === 0).slice(0, MAX_PRODUCTS),
  '/schluessel-reparatur?marke=volkswagen', '/sendungsverfolgung', '/vertrag-widerrufen',
  '/warenkorb', '/kasse', '/impressum', '/widerrufsbelehrung', '/diese-seite-gibt-es-nicht',
];

let leaks = 0;
const counts = new Map();
for (const path of [...new Set(pages)]) {
  let res;
  try { res = await get(BASE + path); } catch (e) { console.log(`ERR  ${path}  ${e.message}`); leaks++; continue; }
  if (res.status >= 500) { console.log(`${res.status}  ${path}`); leaks++; continue; }
  const text = visibleText(res.text);
  const hits = [...text.matchAll(RE)];
  if (!hits.length) continue;
  leaks++;
  for (const h of hits) counts.set(h[1].toLowerCase(), (counts.get(h[1].toLowerCase()) ?? 0) + 1);
  const samples = hits.slice(0, 3).map((h) => `…${text.slice(Math.max(0, h.index - 40), h.index + 40).trim()}…`);
  console.log(`${String(hits.length).padStart(4)}  ${path}\n        ${samples.join('\n        ')}`);
}

console.log(`\n${leaks} of ${new Set(pages).size} pages have Dutch (${locs.length} URLs in sitemap, ${products.length} products).`);
if (counts.size) console.log('top words:', [...counts].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([w, n]) => `${w}:${n}`).join(' '));
process.exit(leaks ? 1 : 0);
