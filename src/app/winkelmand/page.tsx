import React from 'react';
import type { Metadata } from 'next';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import CartView from '@/components/webshop/CartView';
import { getShopProducts } from '@/lib/shopCatalog';
import { isB2B } from '@/lib/b2b';

export const metadata: Metadata = {
  title: { absolute: `${t('nav.cart')} | ${MARKET.brandName}` },
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  // Only the fields the basket needs, so the full catalogue stays on the
  // server instead of shipping ~2 MB of JSON to the browser.
  const slim = (await getShopProducts((await isB2B()) ? 'all' : 'public')).map((p) => ({
    slug: p.slug,
    titleNl: p.titleNl,
    price: p.price,
    image: p.image,
    category: p.category,
  }));

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1.25rem 4rem' }}>
      <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.5rem' }}>
        {t('nav.cart')}
      </h1>
      <CartView products={slim} />
    </div>
  );
}
