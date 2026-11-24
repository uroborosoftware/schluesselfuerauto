import React from 'react';
import type { Metadata } from 'next';
import { isB2B } from '@/lib/b2b';
import { MARKET } from '@/config/market';
import AccountClient from './AccountClient';

export const metadata: Metadata = {
  title: MARKET.id === 'de' ? `Fachhandel-Login | ${MARKET.brandName}` : 'Inloggen Vakhandel | Autosleutel24',
};

export default async function AccountPage() {
  const b2b = await isB2B();

  return <AccountClient isB2B={b2b} />;
}
