import type { Metadata } from 'next';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import { COUPON_CONSENT_TEXT } from '@/lib/coupon';
import { MARKETING_CONSENT_TEXT } from '@/lib/marketing/consent';
import ConfirmConsent from '../../ConfirmConsent';

export const metadata: Metadata = { title: { absolute: `${t('mkt.confirm.title')} | ${MARKET.brandName}` }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * /anmeldung-bestaetigen/<ref>/<token>, the link in the confirmation mail. This
 * render does not touch the database at all: whether the link is genuine is
 * checked when the button is pressed (actions.ts).
 */
export default async function ConfirmPage({ params }: { params: Promise<{ ref: string; token: string }> }) {
  const { ref, token } = await params;
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '3rem 1rem 4rem' }}>
      <ConfirmConsent refId={decodeURIComponent(ref)} token={decodeURIComponent(token)} wording={ref.startsWith('o-') ? MARKETING_CONSENT_TEXT : COUPON_CONSENT_TEXT} />
    </div>
  );
}
