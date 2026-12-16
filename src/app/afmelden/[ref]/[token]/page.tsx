import type { Metadata } from 'next';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import UnsubscribeNow from '../../UnsubscribeNow';

export const metadata: Metadata = { title: { absolute: `${t('unsub.title')} | ${MARKET.brandName}` }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * /afmelden/<ref>/<token> — the link at the bottom of every marketing mail.
 * No login and no questions. This render changes nothing; UnsubscribeNow posts
 * the unsubscribe itself (see actions.ts for why), and the server checks the
 * signature there against the address stored on the order or lead.
 */
export default async function UnsubscribePage({ params }: { params: Promise<{ ref: string; token: string }> }) {
  const { ref, token } = await params;
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '3rem 1rem 4rem' }}>
      <UnsubscribeNow refId={decodeURIComponent(ref)} token={decodeURIComponent(token)} />
    </div>
  );
}
