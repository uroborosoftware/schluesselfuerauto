import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';

/** Who sends this, in the plain-text part: the same facts renderEmail prints under the HTML part (§ 5 DDG). */
export function senderLines(): string {
  const a = SITE_CONFIG.address;
  return `${SITE_CONFIG.fullName}, ${a.street}, ${a.postal} ${a.city}${MARKET.id === 'de' ? `, ${t('footer.netherlands')}` : ''}
${t('inv.kvk')} ${SITE_CONFIG.kvk}${SITE_CONFIG.btw ? ` · ${t('inv.vatId')} ${SITE_CONFIG.btw}` : ''}
${SITE_CONFIG.email} · ${SITE_CONFIG.phone}`;
}
