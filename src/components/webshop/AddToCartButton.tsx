'use client';
import { t } from '@/i18n';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { slug as marketSlug } from '@/config/market';
import { addToCart, type ServiceOption } from '@/lib/cart';

/**
 * "In winkelmand" straight from a list.
 *
 * Search results and the catalogue only offered "Bekijken", so ordering four
 * housings meant four product pages and four journeys back. The list already
 * shows everything the decision needs — photo, price, frequency, transponder —
 * and every parts shop lets you buy from it.
 */
export default function AddToCartButton({
  slug,
  name,
  price,
  disabled = false,
  variant = 'solid',
  service = 'product_only',
  label = t('shop.addToCart'),
}: {
  slug: string;
  /** For analytics only: without it GA4 shows the slug where every other event shows the title. */
  name?: string;
  price?: number | null;
  disabled?: boolean;
  /** `solid` is the primary action; `outline` sits next to another button. */
  variant?: 'solid' | 'outline';
  /** Sold together with the article; the button label must then name it. */
  service?: ServiceOption;
  label?: string;
}) {
  const [added, setAdded] = useState(false);
  // Stays once something was added: the label flips back, the way to the basket should not.
  const [inCart, setInCart] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleClick = () => {
    if (disabled) return;
    addToCart(slug, service, { name, price });
    setAdded(true);
    setInCart(true);
    timer.current = window.setTimeout(() => setAdded(false), 2200);
  };

  const solid = variant === 'solid';

  return (
    <>
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      style={{
        width: '100%',
        background: disabled ? '#e2e8f0' : added ? '#15803d' : solid ? '#2a7d2e' : '#fff',
        color: disabled ? '#94a3b8' : added || solid ? '#fff' : '#2a7d2e',
        border: solid ? 'none' : '1px solid #2a7d2e',
        borderRadius: 4,
        fontWeight: 700,
        fontSize: '0.9rem',
        padding: '0.7rem 0',
        cursor: disabled ? 'default' : 'pointer',
        // A thumb needs 44px; 0.7rem padding on a 0.9rem label gives just that.
        minHeight: 44,
      }}
    >
      {disabled ? t('shop.soldOut') : added ? t('shop.added') : label}
    </button>
    {inCart && (
      <Link href={`/${marketSlug('winkelmand')}`} style={{ display: 'block', marginTop: '0.5rem', fontWeight: 700, fontSize: '0.9rem', color: '#15803d', textDecoration: 'underline', textAlign: 'center' }}>
        {t('buy.toCart')} →
      </Link>
    )}
    </>
  );
}
