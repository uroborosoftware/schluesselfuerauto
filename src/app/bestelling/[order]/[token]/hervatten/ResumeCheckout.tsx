'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { slug } from '@/config/market';
import { t } from '@/i18n';
import { restoreCart, type CartLine } from '@/lib/cart';

/** Puts the order's lines back into the basket and moves on to the checkout. */
export default function ResumeCheckout({ lines }: { lines: CartLine[] }) {
  const router = useRouter();
  useEffect(() => {
    if (lines.length) restoreCart(lines);
    router.replace(`/${slug('afrekenen')}`);
  }, [lines, router]);

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '2rem 1.25rem 4rem', color: '#0f172a' }}>
      <p>{t('resume.cart')} <Link href={`/${slug('afrekenen')}`}>{t('resume.toCheckout')}</Link></p>
    </div>
  );
}
