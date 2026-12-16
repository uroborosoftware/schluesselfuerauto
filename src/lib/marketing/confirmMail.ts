import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { renderEmail } from '@/lib/mailHtml';
import { senderLines } from './mailFooter';
import type { RefKind } from './unsubscribeToken';

/**
 * The one mail that goes out without consent: "was this you?". It must not
 * advertise anything (a confirmation mail with advertising in it is itself
 * unsolicited advertising), so: no offer, no amount, no products, no campaign tag.
 */
export function confirmMail(kind: RefKind, url: string) {
  const title = t('mkt.confirm.title');
  const intro = t(kind === 'l' ? 'mkt.mail.coupon' : 'mkt.mail.order');
  const ask = t('mkt.mail.ask');
  const ignore = t('mkt.mail.ignore');
  return {
    subject: `${title} – ${SITE_CONFIG.name}`,
    text: `${t('coupon.mail.greeting')}

${intro}

${ask}

${url}

${ignore}

${t('coupon.mail.regards')}
${SITE_CONFIG.name}

---
${senderLines()}`,
    html: renderEmail({
      title,
      greeting: t('coupon.mail.greeting'),
      paragraphs: [intro, ask],
      cta: { label: t('mkt.mail.cta'), url },
      after: [ignore],
    }),
  };
}
