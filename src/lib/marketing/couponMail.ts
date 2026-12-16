import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { COUPON_AMOUNT, COUPON_TERMS } from '@/lib/coupon';
import { renderEmail } from '@/lib/mailHtml';
import { formatPrice } from '@/lib/money';
import { senderLines } from './mailFooter';

/** The code, sent once the address is confirmed, or the one reminder a few days later (flows.ts). */
export function couponMail(code: string, unsubscribeUrl: string, campaign: 'coupon' | 'coupon_reminder' = 'coupon') {
  const reminder = campaign === 'coupon_reminder';
  const title = reminder ? `${t('coupon.mail.reminderTitle')} ${SITE_CONFIG.name}` : `${t('coupon.mail.title')} ${formatPrice(COUPON_AMOUNT)}`;
  const intro = t(reminder ? 'coupon.mail.reminderIntro' : 'coupon.mail.intro');
  const help = `${t('coupon.mail.help')} ${SITE_CONFIG.phone}.`;
  const how = `${t('coupon.mail.how')} ${COUPON_TERMS}`;
  const url = `${SITE_CONFIG.domain}/${slug('catalogus')}`;
  return {
    subject: reminder ? title : `${title} – ${code}`,
    text: `${t('coupon.mail.greeting')}

${intro}

  ${code}

${how}

${t('coupon.mail.cta')}: ${url}

${help}

${t('coupon.mail.regards')}
${SITE_CONFIG.name}

---
${t('coupon.mail.reason')}
${t('coupon.mail.unsubscribe')} ${unsubscribeUrl}

${senderLines()}`,
    html: renderEmail({
      preheader: `${code}: ${formatPrice(COUPON_AMOUNT)}`,
      title,
      campaign,
      greeting: t('coupon.mail.greeting'),
      paragraphs: [intro],
      totals: [[t('coupon.mail.code'), code, true]],
      cta: { label: t('coupon.mail.cta'), url },
      note: how,
      after: [help],
      reason: t('coupon.mail.reason'),
      unsubscribeUrl,
    }),
  };
}
