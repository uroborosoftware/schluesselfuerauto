import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { infoStyles as s } from '@/components/webshop/InfoPage';
import { SITE_CONFIG } from '@/config/site.config';
import { PAYMENT_METHODS } from '@/lib/payments';
import { formatPrice, FREE_SHIPPING_FROM, SHIPPING_COST } from '@/lib/money';
import { SERVICE_LABEL, SERVICE_SURCHARGE, type ServiceOption } from '@/lib/services';

export const metadata: Metadata = {
  title: t('order.meta.title'),
  description: t('order.meta.desc'),
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('bestellen')}` },
};

/** Whether this market sells a technician visit at all. */
const TECHNICIAN = !MARKET.unavailableServices.includes('mobile_tech');

/*
 * The services named in step 2 are the ones this market can actually carry
 * out — the same filter servicesFor() applies — so the German page never
 * promises a van from Bussum, and the prices come from the constants the
 * basket charges rather than being typed out again.
 */
const OPTIONAL_SERVICES = (['cut_only', 'send_in', 'mobile_tech'] as ServiceOption[])
  .filter((o) => !MARKET.unavailableServices.includes(o))
  .map((o) => `${SERVICE_LABEL[o]} (${formatPrice(SERVICE_SURCHARGE[o])})`)
  .join(', ');

const STEPS = [
  { title: t('order.s1.t'), text: t('order.s1') },
  { title: t('order.s2.t'), text: `${t('order.s2')} ${OPTIONAL_SERVICES}.` },
  {
    title: t('order.s3.t'),
    // Never a hard-coded iDEAL: the methods are the ones checkout offers.
    text: `${t('order.s3')} ${PAYMENT_METHODS.map((m) => m.label).join(', ')}. ${t('order.s3b')} ${t('order.s3code')}`,
  },
  {
    title: t('order.s4.t'),
    text:
      `${t('order.s4')} ${formatPrice(SHIPPING_COST)}, ${t('order.s4free')} ${formatPrice(FREE_SHIPPING_FROM)}.` +
      (TECHNICIAN ? ` ${t('order.s4tech')}` : ''),
  },
];

export default function OrderingPage() {
  const jsonLd = [{
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `${t('order.howto')} ${MARKET.brandName}`,
    step: STEPS.map((st, i) => ({ '@type': 'HowToStep', position: i + 1, name: st.title, text: st.text })),
  }];
  return (
    <InfoPage crumb={t('order.crumb')} title={t('order.title')} lead={t('order.lead')} jsonLd={jsonLd}>
      <h2>{t('order.in4')}</h2>
      <ol className={s.steps}>{STEPS.map((st) => <li key={st.title}><b>{st.title}</b>{st.text}</li>)}</ol>
      <h2>{t('order.after.t')}</h2>
      <ul>
        <li>{t('order.after.1')}</li>
        <li>{t('order.after.2')}</li>
        <li>{t('order.after.3')} {t('order.after.repair')}</li>
        <li>{t('order.after.status')} <Link href={`/${slug('bestelling-volgen')}`}>{t('link.track')}</Link>.</li>
      </ul>
      <p className={s.tip}><strong>{t('order.tip.label')} </strong>{t('order.tip')}{' '}
        <Link href={`/${slug('advies')}/${t('order.tip.slug')}`}>{t('order.tip.link')}</Link>{' '}
        {t('order.tip.2')}</p>
      <h2>{t('order.more')}</h2>
      <ul>
        <li><Link href={`/${slug('betaalmethoden')}`}>{t('link.paymentMethods')}</Link></li>
        <li><Link href={`/${slug('verzending-en-retour')}`}>{t('ship.title')}</Link></li>
        <li><Link href={`/${slug('reparatie')}`}>{t('link.repair')}</Link></li>
        <li><Link href={`/${slug('zakelijk-bestellen')}`}>{t('link.business')}</Link></li>
        <li><Link href={`/${slug('veelgestelde-vragen')}`}>{t('link.faq')}</Link></li>
      </ul>
    </InfoPage>
  );
}
