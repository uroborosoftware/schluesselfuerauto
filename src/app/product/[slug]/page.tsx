import { alternatesFor } from '@/config/alternates';
import { MARKET, slug as marketSlug, categoryPath } from '@/config/market';
import { t } from '@/i18n';
import { specLabel, specValue } from '@/lib/specs';
import { withBase } from '@/lib/base';
import React from 'react';
import ProductReviews from '@/components/webshop/ProductReviews';
import { reviewsFor } from '@/lib/reviews';
import TrackView from '@/components/webshop/TrackView';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { isB2B } from '@/lib/b2b';
import ProductRelatedSearches from '@/components/webshop/ProductRelatedSearches';
import ProductBundleSection from '@/components/webshop/ProductBundleSection';
import ProductBuyBox from '@/components/webshop/ProductBuyBox';
import VehicleFitmentWidget from '@/components/webshop/VehicleFitmentWidget';
import ProductAccordions from '@/components/webshop/ProductAccordions';
import ProductGallery from '@/components/webshop/ProductGallery';
import ProductAlternatives from '@/components/webshop/ProductAlternatives';
import ProductTrustBar from '@/components/webshop/ProductTrustBar';
import ProductFitmentList from '@/components/webshop/ProductFitmentList';
import StickyBuyBar from '@/components/webshop/StickyBuyBar';
import BackToTop from '@/components/webshop/BackToTop';
import PaymentMethods from '@/components/webshop/PaymentMethods';
import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site.config';
import { getShopProductBySlug } from '@/lib/shopCatalog';
import { productAnswer } from '@/lib/answers';
import { isConsumerProduct } from '@/lib/focus';
import ProductAnswers from '@/components/webshop/ProductAnswers';
import { facetLabel, formatPrice, FREE_SHIPPING_FROM, SHIPPING_COST } from '@/lib/catalog';

/** Categories that require programming after installation. */
const NEEDS_PROGRAMMING_CATEGORIES = new Set([
  'transponders',
  'smart-keys',
  'afstandsbedieningen',
]);

/**
 * Per-product metadata.
 *
 * Every one of these pages used to inherit the webshop layout's title and the
 * root canonical, so all of them carried the same <title> and each declared
 * itself to be the homepage. Titles, descriptions and canonicals now come from
 * the derived catalogue, where they are generated in Dutch per product.
 */
export async function generateMetadata(
  props: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await props.params;
  const entry = await getShopProductBySlug(slug);
  // The market's own spelling: /produkt on the German build. /product 301s there, and a canonical must not.
  const url = `${SITE_CONFIG.domain}/${marketSlug('product')}/${entry?.urlSlug ?? slug}`;

  if (!entry) {
    return { title: { absolute: `${t('prod.notFound')} | ${MARKET.brandName}` } };
  }

  // Answer first: the first sentence is what a search result or an AI answer quotes.
  const description = [
    productAnswer(entry).summary.split(/(?<=\.) /)[0],
    entry.price != null ? `${formatPrice(entry.price)} ${t('prod.metaPrice')}` : null,
  ].filter(Boolean).join(' ').slice(0, 160);

  const indexable = entry.audience === 'public' && isConsumerProduct(entry);
  return {
    title: { absolute: `${entry.titleNl} | ${MARKET.brandName}` },
    description,
    alternates: { canonical: url, languages: indexable ? alternatesFor(['product'], { nl: `/${entry.slug}`, de: `/${entry.urlSlugDe ?? entry.urlSlug}` }) : undefined },
    // Workshop stock stays for sale but out of the index (see src/lib/focus.ts).
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title: entry.titleNl,
      description,
      url,
      images: entry.image ? [{ url: entry.image }] : undefined,
    },
  };
}

export default async function ProductPage(props: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await props.params;

  // Single source of truth: the derived catalogue.
  const entry = await getShopProductBySlug(resolvedParams.slug);

  // Trade lines (lock picks, programmers) only behind the B2B login.
  if (!entry || (entry.audience === 'trade' && !(await isB2B()))) {
    notFound();
  }
  // Any other spelling of the URL resolves to the one public URL.
  if (resolvedParams.slug !== entry.urlSlug) permanentRedirect(`/${marketSlug('product')}/${entry.urlSlug}`);

  /*
   * The battery that belongs in this key, looked up in our own catalogue.
   *
   * This used to come from bundle_mapping.json — 1,146 entries keyed on the
   * previous Shopify catalogue's slugs, with photos on a CDN that no longer
   * answers, so the block never rendered for an A-Key product.
   */
  const batteryProduct = entry.battery ? await getShopProductBySlug(entry.battery, true) : null;
  const batteryData =
    batteryProduct && batteryProduct.price != null
      ? {
          slug: batteryProduct.slug,
          title: batteryProduct.titleNl,
          price: batteryProduct.price,
          image: batteryProduct.image ?? withBase('/images/product-placeholder.svg'),
        }
      : null;

  const answer = productAnswer(entry, batteryProduct?.titleNl);

  // Already merged with the office's overrides; the margin rule is the fallback.
  const sellPrice = entry.price;

  /*
   * No invented reference price.
   *
   * This used to be `sellPrice * 1.8`, shown struck through as a "dealer"
   * price. Nobody was ever charged it. A crossed-out price is a claim that
   * this was once the price, and under BW 6:193c presenting one that never
   * existed is a misleading commercial practice — the same reason the invented
   * reviews and certificates were taken off this site.
   *
   * Put a real figure here when there is a documented dealer average, with the
   * source written down.
   */
  const oldPriceNum: number | null = null;

  const needsProgramming = NEEDS_PROGRAMMING_CATEGORIES.has(entry.category ?? '');

  /** The chips under the title: the specs a customer checks before buying. */
  const HEADLINE_SPECS = ['Frequentie', 'Transponder', 'Sleutelbaard', 'Aantal knoppen', 'Artikelcode'];
  const headlineSpecs = (entry.specs ?? []).filter(([label]) => HEADLINE_SPECS.includes(label));

  const reviews = await reviewsFor(entry.slug);
  const avgRating = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SITE_CONFIG.domain}/${marketSlug('product')}/${entry.urlSlug}#product`,
    name: entry.titleNl,
    description: answer.summary,
    sku: entry.id,
    category: entry.category ?? undefined,
    image: entry.image
      ? [entry.image.startsWith('http') ? entry.image : `${SITE_CONFIG.origin}${entry.image}`]
      : undefined,
    brand: entry.manufacturer
      ? { '@type': 'Brand', name: entry.manufacturer }
      : undefined,
    // The supplier's article number, which is what a customer searches for.
    mpn: entry.articleCode ?? undefined,
    /*
     * What the part fits, as structured data rather than prose. No
     * vehicleModelDate: A-Key publishes no year ranges, and "0/9999" is not a
     * production span — an invented one would be marked-up misinformation.
     */
    isAccessoryOrSparePartFor: entry.fitment.slice(0, 30).map((f) => ({
      '@type': 'Vehicle',
      name: `${f.make} ${f.model}`,
    })),
    offers: sellPrice
      ? {
          '@type': 'Offer',
          url: `${SITE_CONFIG.domain}/${marketSlug('product')}/${entry.urlSlug}`,
          priceCurrency: 'EUR',
          price: sellPrice.toFixed(2),
          availability: entry.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': `${SITE_CONFIG.domain}/#store` },
          // Same facts as /verzending-en-retour.
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: sellPrice >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST,
              currency: 'EUR',
            },
            /*
             * Where we actually ship, per market. This said 'NL' on every
             * build: a German shop telling Google it delivers to the
             * Netherlands is a Merchant Center mismatch against the price and
             * currency on the same page.
             */
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: MARKET.areaServed.identifier },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              // Same as Merchant Center: A-Key hands over in 1–2 working days, the carrier needs 2–3 (3–5 in total).
              handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 3, unitCode: 'DAY' },
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            // The country the buyer is in, not where the parcel returns to.
            applicableCountry: MARKET.areaServed.identifier,
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 14,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
          },
        }
      : undefined,
    // Stars in Google only from real, verified-purchase reviews shown on this page.
    ...(reviews.length ? {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: avgRating.toFixed(1), reviewCount: reviews.length, bestRating: 5, worstRating: 1 },
      review: reviews.slice(0, 10).map((r) => ({ '@type': 'Review', reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 }, author: { '@type': 'Person', name: r.author_name }, datePublished: r.published_at.slice(0, 10), reviewBody: r.body, ...(r.title ? { name: r.title } : {}) })),
    } : {}),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.domain },
      ...(entry.category
        ? [{
            '@type': 'ListItem',
            position: 2,
            name: facetLabel('category', entry.category),
            item: `${SITE_CONFIG.domain}${categoryPath(entry.category)}`,
          }]
        : []),
      {
        '@type': 'ListItem',
        position: entry.category ? 3 : 2,
        name: entry.titleNl,
        item: `${SITE_CONFIG.domain}/${marketSlug('product')}/${entry.urlSlug}`,
      },
    ],
  };

  return (
    <div className="shop-product-page" style={{ background: '#f9fafb', minHeight: '100vh', padding: '2rem 0', fontFamily: 'Inter, sans-serif' }}>
      <TrackView event="view_item" tag={['page_type', 'product']} params={{ value: sellPrice ?? undefined, items: [{ item_id: entry.slug, item_name: entry.titleNl, item_brand: entry.makes[0], item_category: entry.category ?? undefined, price: sellPrice, item_variant: entry.inStock ? 'op_voorraad' : 'niet_op_voorraad' }] }} />
      {/* Plain <script>, not next/script: schema injected after hydration is
          absent from the HTML Googlebot fetches first. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 clamp(1rem, 4vw, 2rem)' }}>

        {/*
          Three blocks, in the order a phone should read them: the photos, the
          price and the button, then everything that supports the decision.
          The fitment check used to sit above all of it — a 400px panel between
          the customer and the product they had just clicked.
        */}
        <div className="shop-product-grid">

          <div className="shop-product-head">
            <nav style={{ fontSize: '.8rem', color: '#64748b', marginBottom: '.6rem' }}>
              <Link href="/" style={{ color: '#64748b', textDecoration: 'none' }}>Webshop</Link>
              <span aria-hidden="true"> › </span>
              {entry.category && (
                <>
                  <Link
                    href={categoryPath(entry.category)}
                    style={{ color: '#64748b', textDecoration: 'none' }}
                  >
                    {facetLabel('category', entry.category)}
                  </Link>
                  <span aria-hidden="true"> › </span>
                </>
              )}
              <span style={{ color: '#0f172a' }}>{entry.articleCode ?? entry.titleNl}</span>
            </nav>

            {/* The title and direct answer sentence were moved to ProductBuyBox to match Crutchfield layout */}

            {entry.replacedBy && (
              <p style={{ fontSize: '.85rem', color: '#92400e', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '.5rem .75rem', margin: '0 0 .75rem' }}>
                {t('prod.replaced1')} <strong>{entry.replacedBy}</strong>. {t('prod.replaced2')}
              </p>
            )}

            {/* Frequency, transponder and blade: what decides whether this key
                can be made to work, before the photo rather than after it. */}
            {headlineSpecs.length > 0 && (
              <dl style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem .5rem', margin: 0, padding: 0 }}>
                {headlineSpecs.map(([label, value]) => (
                  <div
                    key={label}
                    style={{ display: 'flex', gap: '.35rem', alignItems: 'baseline', background: '#eef2f7', borderRadius: 999, padding: '.25rem .7rem', fontSize: '.8rem' }}
                  >
                    <dt style={{ color: '#64748b' }}>{specLabel(label)}</dt>
                    <dd style={{ margin: 0, fontWeight: 700, color: '#0f172a' }}>{specValue(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="shop-product-media">
            <ProductGallery title={entry.titleNl} images={entry.images?.length ? entry.images : entry.image ? [entry.image] : undefined} />
          </div>

          <div className="shop-product-buy">
            <ProductBuyBox
              slug={entry.slug}
              title={entry.titleNl}
              subtitle={answer.summary.split(/(?<=\.) /)[0]}
              brand={entry.manufacturer ?? undefined}
              price={sellPrice || 0}
              oldPrice={oldPriceNum || 0}
              /*
               * The opening paragraph only. The full text — the model list,
               * the alternative article numbers, the supplier's own note —
               * has its own block further down, and printing all of it twice
               * made the page read as if it stuttered.
               */
              description={entry.descriptionNl?.match(/<p>[\s\S]*?<\/p>/)?.[0] ?? entry.descriptionNl}
              needsProgramming={needsProgramming}
              category={entry.category ?? ''}
              inStock={entry.inStock}
              rating={avgRating}
              reviewCount={reviews.length}
            />
          </div>

          <div className="shop-product-extra">
            <div>
              <ProductBundleSection
                mainProductSlug={entry.slug}
                mainProductTitle={entry.titleNl}
                mainProductPrice={sellPrice ?? 0}
                mainProductImage={entry.image ?? withBase('/images/product-placeholder.svg')}
                batteryData={batteryData}
                offerBatteryLink={NEEDS_PROGRAMMING_CATEGORIES.has(entry.category ?? '')}
              />
            </div>
            {/* What a customer can pay with, and who brings it. */}
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '1.1rem 1.25rem' }}>
              <PaymentMethods />
            </div>

            <ProductFitmentList product={entry} />

            <VehicleFitmentWidget
              defaultBrand={entry.makes[0] ?? ''}
              fitment={entry.fitment}
              productChip={entry.chip}
              productBlade={entry.blade}
              productFrequency={entry.frequency}
            />
          </div>
        </div>
      </div>

      <div style={{ padding: '0 1rem' }}>
        <ProductTrustBar />
        {/* Reviews straight under the product, where a buyer still decides. */}
        <div style={{ maxWidth: 1136, margin: '0 auto' }}>
          <ProductReviews reviews={reviews} slug={entry.slug} title={entry.titleNl} />
        </div>
        <ProductAnswers title={entry.titleNl} answer={answer} />
      </div>

      {/* Below the Fold: Product Highlights (Beige Background) */}
      <div style={{ background: '#f6f4eb', padding: 'clamp(2rem, 6vw, 4rem) 1rem', marginTop: '2rem' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <ProductAccordions product={entry} />
        </div>

        <ProductAlternatives product={entry} />
      </div>

      <ProductRelatedSearches product={entry} />

      <BackToTop />

      {/* Follows the page down once the real button is out of view. */}
      <StickyBuyBar
        slug={entry.slug}
        title={entry.titleNl}
        image={entry.image ?? withBase('/images/product-placeholder.svg')}
        price={sellPrice}
        inStock={entry.inStock}
      />
    </div>
  );
}
