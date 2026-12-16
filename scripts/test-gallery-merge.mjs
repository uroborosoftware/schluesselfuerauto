/**
 * Regression test: gallery photos are added to the catalogue photos, not shown
 * instead of them. Runs the real getShopProductBySlug() and the real merchant
 * feed with the database response stubbed: nothing is read from or written to
 * Supabase.
 *
 *   NEXT_PUBLIC_MARKET=de node scripts/test-gallery-merge.mjs     (Node 22.18+; without it: the Dutch build)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const src = new URL('../src/', import.meta.url);

// Node does not know the "@/" alias, extensionless or bare JSON imports; Next does.
registerHooks({
  resolve: (specifier, context, next) => {
    if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
    const own = specifier.startsWith('@/') || (specifier.startsWith('.') && context.parentURL?.startsWith(src.href));
    if (!own) return next(specifier, context);
    const url = specifier.startsWith('@/') ? new URL(specifier.slice(2), src) : new URL(specifier, context.parentURL);
    if (/\.(ts|json)$/.test(url.pathname)) return { url: url.href, shortCircuit: true };
    // "@/i18n" is a directory.
    const file = `${url.href}.ts`;
    return { url: fs.existsSync(new URL(file)) ? file : `${url.href}/index.ts`, shortCircuit: true };
  },
  load: (url, context, next) =>
    url.startsWith(src.href) && url.endsWith('.json')
      ? { format: 'module', source: `export default ${fs.readFileSync(new URL(url), 'utf8')}`, shortCircuit: true }
      : next(url, context),
});

process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://stub.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'stub';
process.env.NEXT_PUBLIC_BASE_PATH = '/webshop'; // as on the live site

let row = null;
let requests = 0;
globalThis.fetch = async () => {
  requests += 1;
  return Response.json(row ? [row] : []);
};

const { getShopProductBySlug, overridesHealthy } = await import('../src/lib/shopCatalog.ts');
const { getProducts } = await import('../src/lib/catalog.ts');
const { isConsumerProduct } = await import('../src/lib/focus.ts');
const { publicImage } = await import('../src/lib/publicImage.ts');
const { GET: feed } = await import('../src/app/feed/google.xml/route.ts');

const base = getProducts('public').find(
  (p) => p.images.length === 2 && p.inStock && p.costPrice != null && isConsumerProduct(p)
);
const [main, second] = base.images.map((u) => `/webshop${u}`);
const added = 'https://blob.example/producten/extra.webp';
const replaced = 'https://blob.example/producten/main.webp';

const productWith = async (override) => {
  row = override && { slug: base.supplierSlug ?? base.slug, ...override };
  await overridesHealthy(); // refills the 60 s memo, as checkout does
  return getShopProductBySlug(base.slug);
};
const imagesWith = async (override) => (await productWith(override)).images;

const before = await productWith(null);
assert.deepEqual(before.images, [main, second], 'no override: catalogue only');

const merged = await productWith({ images: [added] });
assert.deepEqual(merged.images, [main, second, added], '2 catalogue + 1 added = 3, in order');
assert.equal(merged.image, main, 'catalogue main stays the main image');
assert.equal(merged.price, before.price, 'price untouched');

assert.deepEqual(await imagesWith({ images: [] }), [main, second], 'empty gallery');
assert.deepEqual(
  await imagesWith({ images: [base.images[1], second, added, added, null, ''] }),
  [main, second, added],
  'duplicates (with or without the base path) and unusable values dropped'
);
const oldName = '/images/products/akey_1_00000000_0.webp';
assert.deepEqual(
  await imagesWith({ images: [oldName] }),
  [main, second, `/webshop${publicImage(oldName)}`],
  'a supplier file name is still published under its neutral name'
);

const own = await productWith({ image_override: replaced, images: [added] });
assert.equal(own.image, replaced, 'replaced main is the main image');
assert.deepEqual(own.images, [replaced, second, added], 'replaced main first, other catalogue photos kept');
assert.deepEqual(await imagesWith({ image_override: replaced }), [replaced, second], 'replaced main, no gallery');

// The merchant feed: the main photo once, the rest as additional images.
row = { slug: base.supplierSlug ?? base.slug, images: [added] };
await overridesHealthy();
const item = (await (await feed()).text()).split('<item>').find((i) => i.includes(`<g:id>${base.id}</g:id>`));
const links = (tag) => [...item.matchAll(new RegExp(`<g:${tag}>(.*?)</g:${tag}>`, 'g'))].map((m) => m[1]);
assert.equal(links('image_link').length, 1);
assert.ok(links('image_link')[0].endsWith(main), 'feed main photo unchanged');
assert.equal(links('additional_image_link').length, 2);
assert.ok(links('additional_image_link')[0].endsWith(second));
assert.equal(links('additional_image_link')[1], added);

assert.equal(requests, 8, 'every case really went through the (stubbed) database read');

console.log(`product: ${base.slug}\nimages:`, merged.images);
console.log('OK: 2 catalogue + 1 gallery = 3 images, original main first');
