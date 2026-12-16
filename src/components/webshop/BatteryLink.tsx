import Link from 'next/link';
import { categoryPath } from '@/config/market';
import { t } from '@/i18n';

/**
 * Shown when the supplier does not name the cell type. Guessing CR2032 would
 * be right most of the time, and wrong for the customer who opens the key and
 * finds a CR1620.
 */
export default function BatteryLink() {
  return (
    <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem 1.25rem', display: 'flex', flexWrap: 'wrap', gap: '.5rem 1rem', alignItems: 'center' }}>
      <span style={{ fontSize: '.92rem', color: '#334155' }}>{t('pr.battery.loose')}</span>
      <Link href={categoryPath('batterijen')} style={{ color: 'var(--shop-accent)', fontWeight: 700, textDecoration: 'none', fontSize: '.92rem' }}>
        {t('pr.battery.view')} →
      </Link>
    </div>
  );
}
