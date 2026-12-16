import { slug as marketSlug } from '@/config/market';
import { t } from '@/i18n';
import { specLabel, specValue } from '@/lib/specs';
import React from 'react';
import Link from 'next/link';
import { slugify } from '@/lib/utils';

import AddToCartButton from '@/components/webshop/AddToCartButton';
import { CardBuyBlock } from '@/components/webshop/CardExtras';

/**
 * One product in a list view.
 *
 * This card arrived as a template and kept the template's contents: a "Top
 * seller" badge on every product, "Best of 2026", "High quality OEM
 * replacement part" on aftermarket parts, a permanent "In stock", a colour
 * picker with three swatches for products that have no colours, three bullet
 * points about key housings shown on batteries, and an "Open Box €x / Scratch
 * & Dent €y" block whose prices were the real price times 0.85 and 0.8 —
 * conditions this shop does not sell.
 *
 * All of it was a claim to a customer, and none of it was true. Everything
 * below is either passed in from the catalogue or not shown at all. This is
 * the same clean-up that removed the invented reviews and certificates from
 * this site (BW 6:193c).
 */

interface ProductCardProps {
  title: string;
  category: string;
  price: number | null;
  oldPrice?: number | null;
  img: string;
  isBestOf?: boolean;
  /**
   * The catalogue's own slug. Without it the link is rebuilt from the title,
   * which only matches when the displayed title happens to be the one the slug
   * was generated from — for a translated title it does not, and the link
   * lands on a 404.
   */
  slug?: string;
  /** The public URL segment; slug stays the basket key. */
  urlSlug?: string;
  /** One line under the title, from the product's own description. */
  subtitle?: string;
  /** Label/value pairs to show as bullets: make, frequency, transponder. */
  specs?: [string, string][];
  /** Only known when the office tracks stock for this product. */
  inStock?: boolean | null;
  /** Pieces in stock; null when not tracked. */
  stock?: number | null;
  /** Catalogue category slug, for the service add-on line. */
  categorySlug?: string | null;
}

export default function ProductCard({
  title,
  category,
  price,
  oldPrice,
  img,
  slug,
  urlSlug,
  subtitle,
  specs = [],
  inStock = null,
  stock,
  categorySlug = null,
}: ProductCardProps) {
  const href = `/${marketSlug('product')}/${urlSlug ?? slug ?? slugify(title)}`;
  const amount = price ?? NaN;
  const reference = oldPrice ?? NaN;

  // A struck-through price is a claim that this was once the price.
  const hasReference =
    Number.isFinite(reference) && Number.isFinite(amount) && reference > amount;


  return (
    <div className="shop-list-card">
      {/* Image */}
      <div className="shop-list-card-media">
        <Link href={href} style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt={title} loading="lazy" style={{ width: '100%', maxWidth: '220px', aspectRatio: '1', objectFit: 'contain', mixBlendMode: 'multiply' }} />
        </Link>
      </div>

      {/* Details */}
      <div className="shop-list-card-body">
        <Link href={href} style={{ textDecoration: 'none', color: '#0f172a' }}>
          <h2 className="shop-list-card-title" style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.25rem' }}>{title}</h2>
        </Link>

        {subtitle && (
          <div className="shop-list-card-subtitle" style={{ fontSize: '0.95rem', color: '#475569', marginBottom: '0.6rem', lineHeight: 1.5 }}>
            {subtitle}
          </div>
        )}

        <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.6rem' }}>{category}</div>

        {/* Only when the office actually tracks stock for this product. */}
        {inStock === false && (
          <div style={{ color: '#9d201c', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.6rem' }}>
            {t('card.soldOut')}
          </div>
        )}

        {specs.length > 0 && (
          <ul
            className="shop-list-card-specs"
            style={{
              paddingLeft: '1.1rem',
              margin: 0,
              color: '#0f172a',
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              listStyleType: 'disc',
            }}
          >
            {specs.slice(0, 4).map(([label, value]) => (
              <li key={label}>
                <span style={{ color: '#475569' }}>{specLabel(label)}:</span> {specValue(value)}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Price and buy block */}
      <div className="shop-list-card-price">
        <CardBuyBlock slug={slug} title={title} price={price} oldPrice={hasReference ? reference : null} category={categorySlug} stock={inStock === false ? undefined : stock} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
          {slug && <AddToCartButton slug={slug} name={title} price={price} disabled={inStock === false || price == null} />}
          <Link
            href={href}
            className="shop-list-card-secondary-cta"
            style={{
              width: '100%',
              background: '#fff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              fontWeight: 700,
              fontSize: '0.9rem',
              padding: '0.7rem 0',
              textAlign: 'center',
              textDecoration: 'none',
            }}
          >
            {t('home.view')}
          </Link>
        </div>
      </div>
    </div>
  );
}
