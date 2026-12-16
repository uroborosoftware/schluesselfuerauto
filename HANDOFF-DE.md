# German market (schluesselfuerauto.de) — developer handoff

Repository: `schluesselfuerauto` — the German shop only. `npm run dev` / `npm run build` already set `NEXT_PUBLIC_MARKET=de`.
The Dutch shop lives in a separate repository (czterypokoje-lgtm/shop).
Everything market-specific lives in `src/config/market.ts`; UI strings go through
`t()` from `src/i18n` (`nl.ts` / `de.ts`); German long-form content is in `src/content/de/`.

Run locally (`npm run catalog` generates the gitignored `src/lib/catalog.json` and `product-slug-redirects.json`):

    npm install
    npm run catalog
    npm run dev             # German build on http://localhost:3141

Checks that must stay green:

    npx tsc --noEmit
    node --experimental-strip-types scripts/check-market.mjs
    npm run build
    # with `next start -p 3160` running:
    node scripts/check-dutch-leaks.mjs http://localhost:3160 60   # only known false positive: "binnen" on /widerrufsbelehrung
    SEO_CHECK_PORT=3160 node scripts/check-de-seo.mjs
    npm run preview         # OpenNext on local workerd (port 8788)

## Sync with the Dutch shop (16 Dec 2026)

Brought level with the Dutch shop at `cec0026f` (16 Dec, 23:15; fork point: `53edb3cd`). For the next sync, merge three-way from `cec0026f`.

- Second round (`46b0f16c` → `cec0026f`): new header and picture menus, a page per make for housings and remotes (`/marke/<marke>/schluesselgehaeuse`, `/marke/<marke>/funkschluessel`), model page texts, three battery guides, 10 % off the second housing too, loose battery cells, remotes without a transponder chip, more feed data, about 300 photos, the new chat window (`public/embed/`, talks to this shop only).
- Dutch only, left out: Microsoft Ads, Google Customer Reviews, the Google rating in the header, personal KLANT codes, the licence plate field.
- Not checked: whether 10 % off the second item leaves enough margin on every German price (the Dutch check used Dutch prices).

- In: catalogue, stock and photos of 15/16 Dec, buy panel, 10 % off the second key, repair service with the new ordering steps (`/schluessel-reparatur`), company orders, key code required for cutting, invoice as PDF, order status (`/sendungsverfolgung`), branded mails, Google product feed with its check.
- In, rebuilt for Germany:
  - **EUR 5 welcome code** with double opt-in. On as soon as its secrets exist; `SHOP_COUPON=0` switches it off.
  - **Marketing mails** (`src/lib/marketing/flows.ts`). Off until `MARKETING_MAIL_ENABLED=true` and `MARKETING_FLOWS` are set.
  - **Chat assistant** (`src/lib/chat/`). Off until `CHAT_AGENT_ENABLED=1` and `ANTHROPIC_API_KEY` are set.
  - **Six explainer videos** (`public/videos`, German voice and subtitles). Source and how to render: `docs/videos/`.
- Left out on purpose: GA4 server reporting, order source, Dutch address lookup, shipping to Belgium, on-site service.
- The Worker now starts from `custom-worker.mjs`: OpenNext plus two daily crons (`cron.mjs`), marketing run and retention. Without `CRON_SECRET` they do nothing.

Owner, around the deploy (orders work without these, the features named do not):

1. SQL, in this order, on a test project first: `0085_de_sync.sql`, `0086_marketing.sql`, `0087_chat.sql`. **None of the three has run on a real Postgres yet.** A new project runs `schema-de.sql` only.
2. `REVIEW_SECRET`: order status links, review links and discount codes.
3. `MARKETING_LINK_SECRET`, after 0086, at build time and at runtime: turns on the discount form and the marketing box in the checkout.
4. `CRON_SECRET`: the daily deletion that the privacy policy promises, and the marketing run.
5. `RESEND_WEBHOOK_SECRET`, before the marketing mails go on: webhook to `/api/marketing/resend-webhook` with delivered, delivery_delayed, bounced and complained. Open and click tracking stay off.
6. Chat: spend limit in the Anthropic console, data processing agreement, then the two variables. Upstash must be configured, or the shared limits do not apply.
7. `SEND_IN_ADDRESS`: only if old keys go somewhere else than the returns address in `market.ts`.
8. Tax adviser: 21 % Dutch VAT on invoices to German companies with a USt-IdNr. Lawyer: the new sentences in `src/content/de/legal.ts` (sections 8a and 12), the code in return for consent, the consent texts, the unfinished-checkout mail.

Known: the `abandoned_checkout` mail rarely finds anything. It only looks at `pending` orders, and the Mollie webhook turns expired and failed payments into `cancelled`.

Extra checks (no network, no real mail):

    node scripts/check-marketing.mts
    node scripts/check-chat-agent.mts
    node scripts/check-google-feed.mts
    node scripts/check-second-item.mts

## Status (24 Nov 2026) — all four launch branches merged into `launch/de-cloudflare`

- Market layer, German URLs over the Dutch route tree, i18n (`de.ts`), German content, legal pages, checkout (§312j), orders with `market`/`vat_rate`.
- Remaining pages/components translated (keys under `// --- de-ceviri ---`); the Dutch-leak scan finds 1 of 383 pages (the "binnen" false positive).
- Legal/prices (keys under `// --- de-hukuk ---`): PAngV price notes, Lieferzeit, Grundpreis, `/batteriegesetz`, German order e-mail with Widerrufsbelehrung, privacy additions.
- Cloudflare: `wrangler.jsonc`, `open-next.config.ts` (R2 cache), `images.unoptimized`; `vercel.json`, `@vercel/blob` and `src/proxy.ts` are gone. Guide: [docs/DEPLOY-CLOUDFLARE.md](docs/DEPLOY-CLOUDFLARE.md).
- SEO: German category and product slugs (`urlSlugDe`), legacy Dutch URLs 301 to German, hreflang via `src/config/alternates.ts` + `src/data/nl-indexable-paths.json`, indexing on for the production host only.
- Merge decision: the legacy redirects that SEO had put into `src/proxy.ts` now live in `next.config.ts`
  (`redirects()` for `/produkt/<old-slug>`, a `beforeFiles` rewrite for `/product/<slug>` into the route handler
  `src/app/api/legacy-product/[...path]/route.ts`). The IN country block is a Cloudflare WAF rule (guide section 7).
- Known and intended: prices show 21 % MwSt. (`vatRate` stays Dutch until the OSS threshold, see `market.ts`).

## Open items for developers

1. Header/footer still use the Dutch logo file (`autosleutel24-logo-slotenmaker-utrecht.webp`) and the Dutch OG image; brand name "Schlüssel für Auto" is a placeholder.
2. Native-speaker read of `src/content/de/legal.ts` and product copy before indexing.
3. ~~Missing BTW/USt-IdNr in the Impressum~~ filled on 16 Dec 2026 from the Dutch shop.
4. Hreflang follow-up in the **Dutch repo** (last section).

## Owner steps (Türkçe) — sırayla

1. **Cloudflare hesabı** aç, sonra terminalde `npx wrangler login` çalıştır (R2 kovası ve Worker bu hesapta oluşacak; ayrıntı: `docs/DEPLOY-CLOUDFLARE.md` bölüm 1–2).
2. **Gizli anahtarlar:** Mollie, Supabase, Resend, Slack vb. değerleri `wrangler secret` ile gir (bölüm 3). Hiçbirini git'e koyma.
3. **Workers Builds / GitHub:** repoyu Cloudflare'e bağla; build değişkenleri `NEXT_PUBLIC_MARKET=de`, `NEXT_PUBLIC_SITE_URL=https://schluesselfuerauto.de`, `SHOP_INDEXABLE=0` (bölüm 5).
4. **Özel alan adı + DNS:** `schluesselfuerauto.de` ve `www` için custom domain ekle, DNS'i Cloudflare'e geçir (bölüm 6 ve 9). `schluesselfurauto.de` ("fur") 301 ile ana alan adına gitsin.
5. **WAF kuralı:** Hindistan (IN) engeli için bölüm 7'deki kuralı oluştur (`/api/` ve botlar hariç).
6. **Mollie:** PayPal, Klarna, SEPA, kart, Apple Pay yöntemlerini aç; alan adını doğrula; **live key**'i gir; bir test ödemesi yap (bölüm 8).
7. **Supabase webhook URL'si:** yeni alan adına göre güncelle (bölüm 8).
8. **Google Search Console:** Almanya alan adı için ayrı property aç ve `https://schluesselfuerauto.de/sitemap.xml` dosyasını gönder — ancak `SHOP_INDEXABLE` kaldırıldıktan sonra.
9. **GTM konteyneri:** GA4 ve Google Ads etiketlerini ekle; Consent Mode ayarlarını (analytics_storage, ad_storage, ad_user_data, ad_personalization: onay gelene kadar denied) tanımla. Kod GTM'i yalnızca onaydan sonra yükler.
10. **Impressum:** eksik **BTW / USt-IdNr** numarasını `src/config/site.config.ts` içindeki `btw` alanına gir (şu an boş, Impressum'da gizli kalıyor).
11. **Yayına alma:** native Almanca okuma bittikten sonra `SHOP_INDEXABLE` değişkenini build ve runtime ayarlarından kaldır ve yeniden yükle (bölüm 9, adım 6).

Other registrations before the first parcel: LUCID (VerpackG); BattG and ElektroG/WEEE via Stiftung EAR with a German Bevollmächtigter; OSS VAT once EU cross-border B2C passes €10,000/yr (then set `vatRate` to 0.19).

## Dutch repo follow-up: reciprocal hreflang

In the Dutch repository add hreflang for: shop home and catalogue, mapped categories, matching brand and model pages, and matching products.
On each pair emit three alternates: `nl-NL` with the Dutch canonical, `de-DE` with the German canonical, and `x-default` with the same German URL.
Use `urlSlugDe` for the German product URL. Publish a pair only when both canonicals are indexable and each returns a direct 200
(no redirect, no noindex). The German side already emits the reciprocal set from `src/data/nl-indexable-paths.json`; regenerate that list when the Dutch indexable set changes.
