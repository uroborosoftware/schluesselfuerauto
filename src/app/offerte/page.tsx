import type { Metadata } from 'next';
import { MARKET, slug } from '@/config/market';
import QuoteRequest from '@/components/webshop/QuoteRequest';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? `Preisanfrage Autoschlüssel | ${MARKET.brandName}` : 'Prijsaanvraag autosleutel | Autosleutel24',
  description: de
    ? 'Ihr Schlüssel ist nicht im Shop? Geben Sie Ihr Auto an und erhalten Sie innerhalb eines Werktags einen unverbindlichen Preis.'
    : 'Uw sleutel niet in de webshop? Vul uw auto in en ontvang binnen één werkdag een vrijblijvende prijs.',
  alternates: { canonical: `/${slug('offerte')}` },
};

export default async function OffertePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: unknown) => (typeof v === 'string' ? v : '');
  return (
    <main className="shop-container" style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1rem' }}>
      <QuoteRequest make={one(sp.make)} model={one(sp.model)} title={de ? 'Preisanfrage' : 'Prijsaanvraag'} />
    </main>
  );
}
