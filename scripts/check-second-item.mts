/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck — a Node script, see check-google-feed.mts.
// node scripts/check-second-item.mts — 10% off the second key, emergency key or housing, the loose battery cell, and the invoice adds up.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

process.env.NEXT_PUBLIC_MARKET = 'de';
registerHooks({
  resolve(specifier, context, nextResolve) {
    // "server-only" throws outside Next's server build; here it is just a marker.
    if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
    const base = specifier.startsWith('@/') ? new URL(`../src/${specifier.slice(2)}`, import.meta.url)
      : /^\.\.?\//.test(specifier) && context.parentURL?.includes('/src/') ? new URL(specifier, context.parentURL) : null;
    const hit = base && ['', '.ts', '.tsx', '/index.ts'].map((e) => new URL(base.href + e)).find((u) => /\.\w+$/.test(u.pathname) && existsSync(u));
    if (hit) return nextResolve(hit.href, context);
    return nextResolve(specifier, context);
  },
  // The app imports its JSON data without an import attribute (the bundler allows it, bare Node does not).
  load(url, context, nextLoad) {
    return url.endsWith('.json') ? nextLoad(url, { ...context, importAttributes: { type: 'json' } }) : nextLoad(url, context);
  },
});

const { offersSecondKey, onlyLoose, secondKeyDiscount, secondNoun } = await import('../src/lib/services.ts');
const { invoiceLines, invoiceTotals } = await import('../src/lib/invoice.ts');
const { VAT_RATE } = await import('../src/lib/money.ts');
const { looseOf } = await import('../src/lib/shopCatalog.ts');

for (const c of ['behuizingen', 'noodsleutels', 'afstandsbedieningen']) {
  assert.equal(secondKeyDiscount(c, 24.99, 1), 0);
  assert.equal(secondKeyDiscount(c, 24.99, 2), 2.5);
  assert.equal(secondKeyDiscount(c, 24.99, 3), 2.5);
  assert.equal(secondKeyDiscount(c, 24.99, 4), 5);
}
assert.equal(secondKeyDiscount('accessoires', 24.99, 2), 0);
assert.equal(offersSecondKey('behuizingen', 'Behuizing', 1), false);
assert.equal(offersSecondKey('behuizingen', 'Behuizing', null), true);

const item = { slug: 'x', title: 'Behuizing', quantity: 2, service: 'product_only', unitPrice: 24.99, surcharge: 0, discount: 2.5, lineTotal: 47.48 };
const lines = invoiceLines([item] as never, 4.99);
assert.equal(lines.length, 3);
const t = invoiceTotals(lines, 52.47);
assert.ok(Math.abs(t.subtotal - 52.47 / (1 + VAT_RATE)) < 0.02, String(t.subtotal));

const pack = { slug: 'cr2032', category: 'batterijen', titleNl: 'CR2032, 10 Stück', price: 19.95, costPrice: null };
assert.equal(looseOf(pack as never)!.titleNl, 'CR2032, 1 Stück');
assert.equal(looseOf(pack as never)!.price, 2);
assert.equal(looseOf({ ...pack, titleNl: 'CR2032' } as never), null);
assert.equal(onlyLoose([{ slug: 'cr2032--los' }]), true);
assert.equal(onlyLoose([{ slug: 'cr2032--los' }, { slug: 'x' }]), false);
assert.equal(secondNoun('behuizingen').two, '2 Gehäuse');
console.log('OK: second item, loose cell and invoice');
