import React from 'react';
import type { Metadata } from 'next';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import CheckoutForm from '@/components/webshop/CheckoutForm';
import { getShopProducts, toCartProduct } from '@/lib/shopCatalog';
import { isB2B } from '@/lib/b2b';
import { couponReady } from '@/lib/couponCode';
import { consentReady } from '@/lib/marketing/store';
import PaymentMethods from '@/components/webshop/PaymentMethods';

export const metadata: Metadata = {
  title: { absolute: `${t('cart.checkout')} | ${MARKET.brandName}` },
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const slim = (await getShopProducts((await isB2B()) ? 'all' : 'public')).map(toCartProduct);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1.25rem 4rem' }}>
      <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.5rem' }}>
        {t('cart.checkout')}
      </h1>
      <CheckoutForm products={slim} paymentStrip={<PaymentMethods compact />} coupon={couponReady()} marketing={consentReady()} />
    </div>
  );
}
