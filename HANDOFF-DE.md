# German market (schluesselfuerauto.de) — developer handoff

Repository: `schluesselfuerauto` — the German shop only. `npm run dev` / `npm run build` already set `NEXT_PUBLIC_MARKET=de`.
The Dutch shop lives in a separate repository (czterypokoje-lgtm/shop).
Everything market-specific lives in `src/config/market.ts`; UI strings go through
`t()` from `src/i18n` (`nl.ts` / `de.ts`); German long-form content is in
`src/content/de/`.

Run locally:

    npm install
    npm run dev             # German build on http://localhost:3141

Checks that must stay green:

    npx tsc --noEmit
    node --experimental-strip-types scripts/check-market.mjs
    npm run build

## Done on this branch

- Market layer: VAT, shipping, price format (`12,34 €`), phone, address, payment
  methods, analytics hosts, postcode pattern, unavailable services.
- German public URLs over the Dutch route tree: rewrites + 301s in `next.config.ts`
  from `DE_SLUGS` (`/katalog`, `/marke`, `/kategorie`, `/warenkorb`, `/kasse`, ...).
- i18n layer (~550 keys) and German content: advice, FAQ, product copy, shop copy.
- Legal pages: `/impressum`, `/widerrufsbelehrung` (German-only routes), AGB,
  Datenschutz and Cookie-Richtlinie as German branches of the Dutch pages.
  Footer links Impressum + Widerruf on every page (§5 DDG).
- Checkout: German postcodes accepted, iDEAL/Bancontact hidden, button reads
  "zahlungspflichtig bestellen" (§312j BGB), VAT line per market.
- Orders: migration `supabase/0081_orders_market.sql` adds `market` and `vat_rate`.
- SEO plumbing: market-aware `sitemap.ts`, `robots.ts`, `llms.txt`, OnlineStore
  schema, Product schema with German shippingDetails and MerchantReturnPolicy,
  hreflang on home / product / catalog via `alternatesFor()`.
- `allowedOrigins` includes both German domains (server actions 500 otherwise).

## Still to do (in priority order)

1. **Dutch text leaks into the German build.** ~45 files still have hardcoded
   Dutch JSX. Visible on the German homepage today: `WebshopHero` trust list,
   `HomeTrustBands`, `HomeService` cards, `ProductTrustBar`, and
   `ConsentBanner` ("Cookies op autosleutel24.nl"). Move each into `t()` keys
   with the Dutch value kept verbatim in `nl.ts`. Find them with:

       grep -rlE "\b(bedenktijd|werkdagen|Kies bij uw|verzending|bestelling|uw sleutel|Bekijk|Bestel|Wij )\b" src/components src/app

2. **PAngV.** Every price needs "inkl. MwSt., zzgl. Versandkosten" with a link to
   the shipping page, and products need a Lieferzeit. Check `ProductBuyBox`,
   `ProductCard`, `CartView`, `StickyBuyBar`. Packs ("100 Stück") need a Grundpreis.
3. **§18 BattG.** The shop sells key batteries: add a Batteriehinweis section
   (take-back + symbols) and link it from the footer and battery product pages.
4. **Impressum / legal content review** (`src/content/de/legal.ts`): include the
   §36 VSBG statement; do NOT link the EU ODR platform (shut down July 2025);
   Widerrufsbelehrung must stay the statutory template verbatim; Datenschutz must
   list Vercel, Supabase, Mollie, Resend and GA4 with legal basis. Native-speaker
   read before indexing.
5. **German category slugs.** `/kategorie/afstandsbedieningen` mixes languages.
   Add a per-market category slug map next to `DE_SLUGS`; sitemap, links and
   rewrites follow. Product slugs (3,480, Dutch) can stay for now.
6. **hreflang** on brand, model, category, advice and info pages, plus `x-default`,
   reciprocal in both builds.
7. **Brand assets.** German build still ships the Dutch logo
   (`autosleutel24-logo-slotenmaker-utrecht.webp`, also triggers the next/image
   aspect warning) and the Dutch OG image. Brand name "Schlüssel für Auto" is a
   placeholder in `market.ts` — decide before indexing.
8. Extend `scripts/check-market.mjs` with a Dutch-leak scan of the German build.

## Cloudflare Workers deployment

- Follow the [Turkish deployment guide](docs/DEPLOY-CLOUDFLARE.md) for Workers Builds, R2, secrets and DNS.
- Build with `NEXT_PUBLIC_MARKET=de`, `NEXT_PUBLIC_SITE_URL=https://schluesselfuerauto.de` and an empty `NEXT_PUBLIC_BASE_PATH`.
  Keep `SHOP_INDEXABLE=0` until items 1–7 and the native review are done.

## Other launch blockers

- Mollie: enable PayPal, Klarna, SEPA, card, Apple Pay on the profile and verify the
  German domain, otherwise methods silently do not appear.
- Registrations before the first parcel: LUCID (VerpackG); then BattG and
  ElektroG/WEEE via Stiftung EAR with a German Bevollmächtigter; OSS VAT once
  EU cross-border B2C passes €10,000/yr (then set `vatRate` to 0.19).
- Separate Google Search Console property for the German domain.
