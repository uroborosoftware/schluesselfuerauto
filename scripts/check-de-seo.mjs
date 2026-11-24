import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { load } from 'cheerio';

process.env.NEXT_PUBLIC_MARKET = 'de';
const { SITE_ORIGINS, categoryPath, germanSlugPairs, slug } = await import('../src/config/market.ts');
const catalog = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url)));
const dutchPaths = new Set(JSON.parse(readFileSync(new URL('../src/data/nl-indexable-paths.json', import.meta.url))));
const port = Number(process.env.SEO_CHECK_PORT ?? 3153);
const host = new URL(SITE_ORIGINS.de).host;

function get(path, requestHost = host) {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: '127.0.0.1',
      port,
      path,
      headers: { Host: requestHost, 'User-Agent': 'Twitterbot' },
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.setTimeout(45_000, () => req.destroy(new Error(`Timed out: ${path}`)));
    req.on('error', reject);
    req.end();
  });
}

async function checkAll(items, check) {
  const iterator = items[Symbol.iterator]();
  const failures = [];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (const item of iterator) {
      try {
        await check(item);
      } catch (error) {
        failures.push(`${JSON.stringify(item)}: ${error.message}`);
      }
    }
  }));
  assert.equal(failures.length, 0, `${failures.length} failures:\n${failures.slice(0, 30).join('\n')}`);
}

const sitemap = await get('/sitemap.xml');
assert.equal(sitemap.status, 200);
const urls = load(sitemap.body, { xml: true })('url > loc').map((_, el) => el.children[0].data).get();
assert.ok(urls.length > 0, 'Sitemap is empty');
assert.equal(new Set(urls).size, urls.length, 'Sitemap has duplicate URLs');
const prefixes = new Map(germanSlugPairs().map(({ de, nl }) => [de, nl]));
const productsByGermanSlug = new Map(catalog.products.map((p) => [p.urlSlugDe, p]));
const categoriesByPath = new Map(Object.keys(catalog.facets.category).map((id) => [categoryPath(id), id]));
const redirects = new Map();
assert.equal(productsByGermanSlug.size, catalog.products.length, 'Duplicate German product slug');
assert.equal(categoriesByPath.size, Object.keys(catalog.facets.category).length, 'Duplicate German category slug');
const legacyPrefixes = new Set(prefixes.values());

for (const [path, id] of categoriesByPath) {
  redirects.set(`/categorie/${id}`, path);
  if (path !== `/kategorie/${id}`) redirects.set(`/kategorie/${id}`, path);
}
for (const product of catalog.products) {
  const code = product.articleCode.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  assert.match(product.urlSlugDe, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(product.urlSlugDe === code || product.urlSlugDe.endsWith('-' + code), product.urlSlugDe);
  const target = `/${slug('product')}/${product.urlSlugDe}`;
  redirects.set(`/product/${product.urlSlug}`, target);
  const oldGerman = `/${slug('product')}/${product.urlSlug}`;
  if (oldGerman !== target) redirects.set(oldGerman, target);
}

let clusters = 0;
await checkAll(urls, async (url) => {
  const { origin, pathname, search } = new URL(url);
  assert.equal(origin, SITE_ORIGINS.de);
  assert.equal(search, '');
  const page = await get(pathname);
  assert.equal(page.status, 200, 'Expected a direct 200');
  assert.equal(page.headers.location, undefined);
  assert.doesNotMatch(page.headers['x-robots-tag'] ?? '', /noindex/i);
  const $ = load(page.body);
  assert.deepEqual($('link[rel="canonical"]').map((_, el) => $(el).attr('href')).get(), [url]);
  assert.doesNotMatch($('meta[name="robots"], meta[name="googlebot"]').map((_, el) => $(el).attr('content')).get().join(','), /noindex/i);

  for (const el of $('script[type="application/ld+json"]')) {
    JSON.stringify(JSON.parse($(el).text()), (_, value) => {
      if (typeof value !== 'string' || !value.startsWith(SITE_ORIGINS.de + '/')) return value;
      const path = new URL(value).pathname;
      const [, route, segment] = path.split('/');
      assert.ok(!legacyPrefixes.has(route), `Legacy JSON-LD URL: ${value}`);
      if (route === slug('product')) assert.ok(productsByGermanSlug.has(segment), value);
      if (route === slug('categorie')) assert.ok(categoriesByPath.has(path), value);
      return value;
    });
  }

  const [, route, segment] = pathname.split('/');
  const category = categoriesByPath.get(pathname);
  const product = route === slug('product') ? productsByGermanSlug.get(segment) : undefined;
  assert.ok(route !== slug('product') || product, 'Unknown German product slug');
  const legacyRoute = prefixes.get(route);
  if (legacyRoute && !category && !product) {
    redirects.set(pathname.replace(`/${route}`, `/${legacyRoute}`), pathname);
  }

  let dutchPath;
  if (pathname === '/') dutchPath = '';
  else if (category) dutchPath = `/categorie/${category}`;
  else if (product) dutchPath = `/product/${product.urlSlug}`;
  else if (route === slug('catalogus')) dutchPath = '/catalogus';
  else if (route === slug('merk')) dutchPath = pathname.replace(`/${route}`, '/merk');

  const languages = Object.fromEntries($('link[rel="alternate"][hreflang]').map((_, el) => [
    [$(el).attr('hreflang'), $(el).attr('href')],
  ]).get());
  if (dutchPaths.has(dutchPath)) {
    assert.deepEqual(languages, { 'nl-NL': SITE_ORIGINS.nl + dutchPath, 'de-DE': url, 'x-default': url });
    clusters++;
  } else {
    assert.deepEqual(languages, {});
  }
});
console.log(`Verified ${urls.length} sitemap URLs and ${clusters} hreflang clusters.`);

await checkAll(redirects, async ([oldPath, target]) => {
  const page = await get(oldPath);
  assert.equal(page.status, 301);
  const location = new URL(page.headers.location, SITE_ORIGINS.de);
  assert.equal(location.origin, SITE_ORIGINS.de);
  assert.equal(location.pathname, target);
});
console.log(`Verified ${redirects.size} legacy 301 redirects.`);

const robots = await get('/robots.txt');
assert.match(robots.body, /^Allow: \/$/m);
for (const preview of ['preview.schluesselfuerauto.de', 'shop-preview.example.workers.dev']) {
  const page = await get('/katalog', preview);
  assert.match(page.headers['x-robots-tag'] ?? '', /noindex/);
  const previewRobots = await get('/robots.txt', preview);
  assert.match(previewRobots.body, /^Disallow: \/$/m);
}
const filtered = await get('/katalog?category=afstandsbedieningen');
const $filtered = load(filtered.body);
assert.match($filtered('meta[name="robots"]').attr('content') ?? '', /noindex/);
assert.equal($filtered('link[rel="alternate"][hreflang]').length, 0);
assert.equal($filtered('link[rel="canonical"]').attr('href'), SITE_ORIGINS.de + categoryPath('afstandsbedieningen'));

const workshop = catalog.products.filter((p) => p.audience === 'public' && p.category === 'accessoires');
let checkedWorkshop = false;
for (const product of workshop) {
  const page = await get(`/produkt/${product.urlSlugDe}`);
  if (page.status !== 200) continue;
  const $ = load(page.body);
  assert.match($('meta[name="robots"]').attr('content') ?? '', /noindex/);
  assert.equal($('link[rel="alternate"][hreflang]').length, 0);
  checkedWorkshop = true;
  break;
}
assert.ok(checkedWorkshop, 'No public workshop product could be checked');
console.log('Verified production robots, preview robots, filtered catalogue and workshop noindex.');
