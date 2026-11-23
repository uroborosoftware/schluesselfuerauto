// node --experimental-strip-types scripts/check-market.mjs
//
// Self-check for the market layer — the parts where a mistake sells something
// we cannot deliver, or refuses an order we can.
//
// Each assertion below stands for a bug that existed or nearly did:
//
//  1. The Dutch market is UNCHANGED. Every German change runs through the same
//     modules the live Dutch shop uses, so the first job here is to prove
//     EUR 4,99 / EUR 25 / 21% / iDEAL / "op aanvraag" still come out as before.
//
//  2. "Monteur aan huis" is not on sale in Germany. The technicians drive out
//     of Bussum, and the postcode check cannot catch this on its own:
//     inCoreArea() reads the first FOUR digits, so Duesseldorf 40210 -> 4021
//     lands inside the Dutch Betuwe range [4000,4299] and a German buyer would
//     have been told a technician comes as a normal booking.
//
//  3. German postcodes are accepted, per market. Before the gate was
//     market-aware the German shop rejected every German order with
//     "Controleer uw postcode (bijv. 1234 AB)".
//
//  4. iDEAL and Bancontact are not offered to German buyers, and every route
//     has a German spelling — otherwise the rewrite table in next.config.ts
//     points at nothing and the page 404s.
//
// Pure reads: no network, no database, no build required.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

/*
 * Teach bare Node the "@/..." alias that tsconfig.json maps to ./src — the
 * same hook as scripts/check-order-finalize.mjs, for the same reason:
 * services.ts imports '@/config/market', and Node resolves neither the alias
 * nor the missing .ts extension.
 */
import { existsSync } from 'node:fs';

/*
 * "@/x" resolves to src/x.ts OR src/x/index.ts — "@/i18n" is a directory.
 * Next's bundler handles both; bare Node needs to be told, and appending .ts
 * unconditionally is why this check broke the moment a directory module
 * appeared in the import graph.
 */
const aliasTarget = (rest) => {
  if (/\.(ts|tsx|mts|js|mjs|jsx|json)$/.test(rest)) return rest;
  const file = new URL(`../src/${rest}.ts`, import.meta.url);
  return existsSync(file) ? `${rest}.ts` : `${rest}/index.ts`;
};

const HAS_EXT = /\.(ts|tsx|mts|js|mjs|jsx|json)$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${aliasTarget(specifier.slice(2))}`, import.meta.url).href, context);
    }
    /*
     * TypeScript source omits extensions on relative imports too ("./nl"),
     * and src/i18n/index.ts imports its dictionaries that way. Bare Node
     * resolves neither the missing extension nor the directory index.
     */
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !HAS_EXT.test(specifier)) {
      const from = context.parentURL ?? import.meta.url;
      const asFile = new URL(`${specifier}.ts`, from);
      return nextResolve(existsSync(asFile) ? asFile.href : new URL(`${specifier}/index.ts`, from).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { MARKETS } = await import('../src/config/market.ts');

const nl = MARKETS.nl;
const de = MARKETS.de;

// ------------------------------------------------------- 1. Dutch is untouched
assert.equal(nl.shippingCost, 4.99, 'NL shipping changed');
assert.equal(nl.freeShippingFrom, 25.0, 'NL free-shipping threshold changed');
assert.equal(nl.vatRate, 0.21, 'NL VAT changed');
assert.equal(nl.formatPrice(4.99), '€4,99', 'NL price format changed');
assert.equal(nl.formatPrice(null), 'op aanvraag', 'NL null-price wording changed');
assert.equal(nl.htmlLang, 'nl');
assert.deepEqual(
  nl.paymentMethods.map((m) => m.id),
  ['ideal', 'applepay', 'bancontact', 'creditcard', 'paypal'],
  'NL payment methods changed — iDEAL is ~72% of Dutch online payments'
);
assert.equal(nl.unavailableServices.length, 0, 'NL must offer every service');

// ------------------------------------------------- 2. German money and language
assert.equal(
  de.vatRate,
  0.21,
  'German VAT must stay the Dutch rate until OSS registration — see DE_VAT_RATE'
);
assert.equal(de.formatPrice(6.99), '6,99 €', 'German writes the symbol last');
assert.equal(de.formatPrice(null), 'auf Anfrage');
assert.equal(de.htmlLang, 'de');
assert.equal(de.ogLocale, 'de_DE');
assert.equal(de.areaServed.identifier, 'DE');

// ------------------------------------------------------- 3. Payment methods
const deIds = de.paymentMethods.map((m) => m.id);
assert.ok(!deIds.includes('ideal'), 'iDEAL does not exist for a German buyer');
assert.ok(!deIds.includes('bancontact'), 'Bancontact does not exist for a German buyer');
assert.ok(deIds.includes('paypal'), 'PayPal leads in Germany');
assert.ok(deIds.length > 0, 'a market with no payment method cannot take an order');

// --------------------------------------------------------------- 4. Postcodes
assert.ok(nl.postcodePattern.test('1404 HT'), 'NL postcode with space rejected');
assert.ok(nl.postcodePattern.test('1404HT'), 'NL postcode without space rejected');
assert.ok(!nl.postcodePattern.test('40210'), 'NL must not accept a German postcode');
assert.ok(!nl.postcodePattern.test('0404 HT'), 'NL postcodes do not start with 0');

assert.ok(de.postcodePattern.test('40210'), 'Duesseldorf postcode rejected by the German shop');
assert.ok(de.postcodePattern.test('10115'), 'Berlin postcode rejected by the German shop');
assert.ok(!de.postcodePattern.test('1404 HT'), 'DE must not accept a Dutch postcode');
assert.ok(!de.postcodePattern.test('4021'), 'a 4-digit postcode is not German');

// ------------------------------------------------------------------- 5. Slugs
assert.equal(de.slugs.afrekenen, 'kasse');
assert.equal(de.slugs.winkelmand, 'warenkorb');
assert.equal(de.slugs.catalogus, 'katalog');
assert.equal(nl.slugs.catalogus, 'catalogus', 'Dutch slugs must stay identity-mapped');
for (const key of Object.keys(nl.slugs)) {
  assert.ok(de.slugs[key], `no German spelling for route "${key}" — it would 404 on the German site`);
}

// ------------------------------- 6. The undeliverable service, and the filter
assert.ok(
  de.unavailableServices.includes('mobile_tech'),
  'a technician from Bussum cannot visit a German address'
);

/*
 * And the filter actually bites. servicesFor() is the one chokepoint the buy
 * box, the cards, the cart AND the server-side check in api/checkout/route.ts
 * all pass through, so this is what stops a crafted request buying a
 * technician visit to Hamburg.
 *
 * services.ts reads MARKET once at import time, so each market needs its own
 * child process with NEXT_PUBLIC_MARKET set.
 */
const { execFileSync } = await import('node:child_process');
const probe = `
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const base = pathToFileURL(process.cwd() + '/').href;
const HAS_EXT = /\\.(ts|tsx|mts|js|mjs|jsx|json)$/;
registerHooks({ resolve(s, c, n) {
  if (s.startsWith('@/')) {
    const r = s.slice(2);
    const t = HAS_EXT.test(r) ? r : (existsSync(new URL('./src/' + r + '.ts', base)) ? r + '.ts' : r + '/index.ts');
    return n(new URL('./src/' + t, base).href, c);
  }
  if ((s.startsWith('./') || s.startsWith('../')) && !HAS_EXT.test(s)) {
    const from = c.parentURL || base;
    const f = new URL(s + '.ts', from);
    return n(existsSync(f) ? f.href : new URL(s + '/index.ts', from).href, c);
  }
  return n(s, c);
} });
const { servicesFor } = await import('./src/lib/services.ts');
process.stdout.write(JSON.stringify(servicesFor('afstandsbedieningen')));
`;
const { fileURLToPath } = await import('node:url');
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const run = (market) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      ['--experimental-strip-types', '--input-type=module', '-e', probe],
      { cwd: repoRoot, env: { ...process.env, NEXT_PUBLIC_MARKET: market }, encoding: 'utf8' }
    )
  );

const nlServices = run('nl');
const deServices = run('de');
assert.ok(nlServices.includes('mobile_tech'), 'NL must still sell Monteur aan huis');
assert.ok(!deServices.includes('mobile_tech'), 'DE must NOT sell Monteur aan huis');
assert.ok(deServices.includes('cut_only'), 'frezen travels by post and stays on sale in DE');
assert.ok(deServices.includes('send_in'), 'elektronica overzetten travels by post too');

console.log('check-market: OK');
console.log(`  NL services for afstandsbedieningen: ${nlServices.join(', ')}`);
console.log(`  DE services for afstandsbedieningen: ${deServices.join(', ')}`);
