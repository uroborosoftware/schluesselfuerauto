import { withBase } from '@/lib/base';
import React from 'react';
import ProductCard from './ProductCard';
import { MARKET } from '@/config/market';
import { formatPrice, facetLabel } from '@/lib/catalog';
import type { ShopProduct } from '@/lib/shopCatalog';

interface ProductCarouselProps {
  products: ShopProduct[];
}

export default function ProductCarousel({ products }: ProductCarouselProps) {
  return (
    <div className="snap-carousel">
      {products.map((p) => (
        <div key={p.id} className="snap-carousel-item" style={{ width: '280px', flexShrink: 0 }}>
          <ProductCard
            slug={p.slug}
                urlSlug={p.urlSlug}
            title={p.titleNl}
            category={p.category ? facetLabel('category', p.category) : (MARKET.id === 'de' ? 'Autoteil' : 'Auto-onderdeel')}
            /*
             * The merged price, so a price the office corrected is the price on
             * the card. The struck-through "oldPrice" that used to sit next to
             * it was `price * 1.4` — a reference price nobody was ever charged.
             */
            price={formatPrice(p.price)} amount={p.price} categorySlug={p.category} stock={p.stockQuantity}
            img={p.image ?? withBase('/images/product-placeholder.svg')}
            inStock={p.inStock}
          />
        </div>
      ))}
    </div>
  );
}
