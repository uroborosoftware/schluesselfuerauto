import Link from 'next/link';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { unitPrice } from '@/lib/grundpreis';

/**
 * The PAngV (§ 6 Abs. 1 Nr. 1, § 4) note that has to sit next to every price:
 * "inkl. MwSt., zzgl. Versandkosten" with the shipping costs one click away,
 * plus the Grundpreis when the title states a pack size. German build only —
 * the Dutch shop is unchanged. No hooks, so server and client can both render it.
 */
export default function PriceNote({
  title,
  price,
  delivery = false,
  className,
}: {
  /** Product title, to read a pack size from. Omit where there is no single product (cart total). */
  title?: string;
  /** The product's own price, not including any service. */
  price?: number | null;
  /** Add "Lieferzeit 3–5 Werktage" (product page). */
  delivery?: boolean;
  className?: string;
}) {
  if (MARKET.id !== 'de') return null;
  const unit = title ? unitPrice(title, price ?? null) : null;
  return (
    <span className={className} style={{ display: 'block', fontSize: '.78rem', lineHeight: 1.45, color: '#64748b', fontWeight: 400 }}>
      {t('dh.inclVat')}, {t('dh.plus')}{' '}
      <Link href={`/${slug('verzending-en-retour')}`} style={{ color: 'inherit', textDecoration: 'underline' }}>{t('dh.shipping')}</Link>
      {delivery && <> · {t('home.delivery')}</>}
      {unit && <><br />{t('dh.basePrice')}: {unit.text} / {t('dh.piece')} ({unit.size} {t('dh.piece')})</>}
    </span>
  );
}
