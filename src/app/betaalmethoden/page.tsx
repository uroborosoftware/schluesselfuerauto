import { slug } from '@/config/market';
import { t, type StringKey } from '@/i18n';
import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { infoStyles as s } from '@/components/webshop/InfoPage';
import { SITE_CONFIG } from '@/config/site.config';
import { PAYMENT_METHODS } from '@/lib/payments';
import { VAT_RATE } from '@/lib/money';

export const metadata: Metadata = {
  title: t('meta.pay.title'),
  description: t('meta.pay.desc'),
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('betaalmethoden')}` },
};

/*
 * One line per method the shop actually offers, read from PAYMENT_METHODS —
 * the list checkout sends to Mollie. Writing the methods out here is how this
 * page came to promise iDEAL and Bancontact to German buyers, for whom
 * neither exists.
 */
const DESCRIPTION: Record<string, StringKey> = {
  ideal: 'pay.d.ideal',
  bancontact: 'pay.d.bancontact',
  creditcard: 'pay.d.creditcard',
  paypal: 'pay.d.paypal',
  applepay: 'pay.d.applepay',
  banktransfer: 'pay.d.banktransfer',
};

export default function PaymentPage() {
  return (
    <InfoPage crumb={t('link.paymentMethods')} title={t('link.paymentMethods')} lead={t('pay.lead')}>
      <h2>{t('pay.how')}</h2>
      <ul>
        {PAYMENT_METHODS.map((m) => (
          <li key={m.id}>
            <strong>{m.label}</strong>
            {DESCRIPTION[m.id] ? <>: {t(DESCRIPTION[m.id])}</> : null}
          </li>
        ))}
      </ul>
      <h2>{t('prod.goodToKnow')}</h2>
      <ul>
        <li>{t('pay.vatPre')} {Math.round(VAT_RATE * 100)}% {t('pay.vatPost')}</li>
        <li>{t('pay.when')}</li>
        <li>{t('pay.failed')}</li>
        <li>{t('pay.noInvoice')}</li>
      </ul>
      <p className={s.tip}><strong>{t('pay.b2b.label')} </strong>{t('pay.b2b')}{' '}
        <Link href={`/${slug('zakelijk-bestellen')}`}>{t('link.business')}</Link>{' '}
        {t('pay.b2b.2')}</p>
    </InfoPage>
  );
}
