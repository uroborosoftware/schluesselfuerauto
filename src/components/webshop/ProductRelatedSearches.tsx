import { MARKET, slug, categoryPath } from '@/config/market';

const de = MARKET.id === 'de';
import React from 'react';
import { slugify } from '@/lib/utils';
import Link from 'next/link';
import type { ShopProduct } from '@/lib/shopCatalog';
import { facetLabel } from '@/lib/catalog';

export default function ProductRelatedSearches({ product }: { product: ShopProduct }) {
  const searches = [];

  if (product.makes && product.makes.length > 0) {
    const primaryMake = product.makes[0];
    searches.push({
      label: de ? `${primaryMake} Autoschlüssel` : `${primaryMake} autosleutels`,
      href: `/${slug('merk')}/${slugify(primaryMake)}`
    });
    
    if (product.category) {
      searches.push({
        label: `${primaryMake} ${de ? facetLabel('category', product.category) : facetLabel('category', product.category).toLowerCase()}`,
        href: `/${slug('catalogus')}?makes=${primaryMake}&category=${product.category}`
      });
    }
  }

  if (product.category) {
    searches.push({
      label: de ? `Alle ${facetLabel('category', product.category)}` : `Alle ${facetLabel('category', product.category).toLowerCase()}`,
      href: categoryPath(product.category)
    });
  }

  if (searches.length === 0) return null;

  return (
    <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0f172a' }}>
        {de ? 'Ähnliche Suchanfragen' : 'Gerelateerde zoekopdrachten'}
      </h2>
      <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1.5rem' }}>
        {de ? `Suchanfragen zu ${product.titleNl}` : `Zoekopdrachten gerelateerd aan ${product.titleNl.toLowerCase()}`}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem' }}>
        {searches.map((search) => (
          <Link
            key={search.label}
            href={search.href}
            className="related-search-link"
          >
            {search.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
