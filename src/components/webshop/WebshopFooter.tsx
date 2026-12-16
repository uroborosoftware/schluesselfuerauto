import { t } from '@/i18n';
import { slug, MARKET } from '@/config/market';
import Link from 'next/link';
import { CARRIERS, LOGOS } from '@/components/webshop/PaymentMethods';
import ConsentPreferencesButton from '@/components/ConsentBanner/ConsentPreferencesButton';
import { SITE_CONFIG, WHATSAPP_URL, isBtwConfigured } from '@/config/site.config';
import { PAYMENT_METHODS } from '@/lib/payments';
import { FREE_SHIPPING_FROM, formatPrice } from '@/lib/money';
import { withBase } from '@/lib/base';
import styles from './WebshopFooter.module.css';

/*
 * Dark footer: three promises on top (reachable, help choosing, rated), four
 * link/logo columns below. Every claim is one we can back: the 24/7 line is
 * SITE_CONFIG.hours, the rating is the real Google score, the logos are the
 * Mollie methods and carriers we actually use. Every link goes to a page that exists.
 */

const Icon = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z';
const CAMERA = 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
const STAR = 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z';
const EURO = 'M18 7a7 7 0 1 0 0 10M4 10h10M4 14h10';
const TRUCK = 'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z';
const INFO = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01';

const Logo = ({ id, label }: { id: string; label: string }) => (
  <li className={styles.tile} title={label}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={withBase(`/images/logos/${id}.svg`)} alt={label} loading="lazy" />
  </li>
);

/*
 * Hrefs go through slug() so the German build links straight to /kasse,
 * /ratgeber and so on. Linking to the Dutch spelling would still resolve —
 * the 301s in next.config.ts catch it — but every internal link would then
 * cost a redirect hop, which is wasted crawl budget and a slower click.
 */
const SERVICE: [string, string][] = [
  [`/${slug('reparatie')}`, t('link.repair')],
  [`/${slug('bestellen')}`, t('link.howToOrder')],
  [`/${slug('betaalmethoden')}`, t('link.paymentMethods')],
  [`/${slug('verzending-en-retour')}`, t('link.shipping')],
  [`/${slug('bestelling-volgen')}`, t('link.track')],
  [`/${slug('verzending-en-retour')}#retour`, t('link.returns')],
  [`/${slug('zakelijk-bestellen')}`, t('link.business')],
  ['/offerte', t('link.quote')],
  [`/${slug('contact')}`, t('link.contact')],
  [`/${slug('account')}`, t('link.businessLogin')],
];
const COMPANY: [string, string][] = [
  [`/${slug('over-ons')}`, t('link.about')],
  [`/${slug('catalogus')}`, t('link.allProducts')],
  [`/${slug('merken')}`, t('link.brands')],
  [`/${slug('advies')}`, t('link.advice')],
  [`/${slug('veelgestelde-vragen')}`, t('link.faq')],
  [`/${slug('algemene-voorwaarden')}`, t('link.terms')],
  [`/${slug('privacybeleid')}`, t('link.privacy')],
  [`/${slug('cookiebeleid')}`, t('link.cookies')],
  [`/${slug('herroepen')}`, t('withdraw.title')],
  /*
   * §5 DDG requires the Impressum to be reachable from every page, and the
   * Widerrufsbelehrung belongs beside it. Both routes exist only on the German
   * build (they notFound() on the Dutch one), so they are added per market
   * rather than translated into the Dutch list.
   */
  ...(MARKET.id === 'de'
    ? ([['/impressum', t('link.imprint')], ['/widerrufsbelehrung', t('link.withdrawal')], ['/batteriegesetz', t('dh.batt.link')], [`/${slug('verzending-en-retour')}#gewaehrleistung`, 'Gesetzliche Gewährleistung']] as [string, string][])
    : []),
];

export default function WebshopFooter() {
  const payLogos = PAYMENT_METHODS.flatMap((m) => LOGOS[m.id] ?? []);
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <section>
            <h4 className={styles.head}><Icon d={PHONE} />{t('footer.forYou')}</h4>
            <ul className={styles.contact}>
              <li>
                <span className={styles.dot} aria-hidden="true" />
                <div>
                  <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a>
                  <small>{SITE_CONFIG.hoursShort}</small>
                </div>
              </li>
              <li>
                <span className={styles.dot} aria-hidden="true" />
                <div>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                  <small>{t('footer.waSmall')}</small>
                </div>
              </li>
              <li>
                <span className={styles.dot} aria-hidden="true" />
                <div>
                  <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>
                  <small>{t('footer.forOrders')}</small>
                </div>
              </li>
            </ul>
          </section>

          <section>
            <h4 className={styles.head}><Icon d={CAMERA} />{t('footer.whichKey')}</h4>
            <div className={styles.promo}>
              <div className={styles.promoTile}>
                <strong>{t('footer.photo')}</strong>
                <span>{t('footer.photoEq')}</span>
              </div>
              <div>
                <p>{t('why.photo.text')}</p>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={styles.outline}>{t('footer.sendPhoto')}</a>
              </div>
            </div>
          </section>

          {/* The Google profile is the Dutch key service's; abroad it would read as this shop's rating. */}
          {MARKET.id === 'nl' && <section>
            <h4 className={styles.head}><Icon d={STAR} />Beoordeeld met {SITE_CONFIG.rating.replace('.', ',')} op Google</h4>
            <div className={styles.promo}>
              <div className={styles.badge}>
                <small>Google</small>
                <strong>{SITE_CONFIG.rating.replace('.', ',')}</strong>
                <span aria-hidden="true">★★★★★</span>
                <small>{SITE_CONFIG.reviewCount} reviews</small>
              </div>
              <div>
                <p>{t('footer.rating')} <b>{SITE_CONFIG.rating.replace('.', ',')}</b>. Lees zelf wat zij over onze service zeggen.</p>
                <a href={SITE_CONFIG.social.google} target="_blank" rel="noopener noreferrer" className={styles.outline}>{t('footer.readReviews')}</a>
              </div>
            </div>
          </section>}
        </div>

        <div className={styles.bottomGrid}>
          <section>
            <h4 className={styles.head}><Icon d={EURO} />{t('shop.securePayment')}</h4>
            <ul className={styles.tiles}>{payLogos.map((l) => <Logo key={l.id} {...l} />)}</ul>
          </section>
          <section>
            <h4 className={styles.head}><Icon d={TRUCK} />{t('footer.fastDelivery')}</h4>
            <ul className={styles.tiles}>{CARRIERS.map((c) => <Logo key={c.id} {...c} />)}</ul>
            <p className={styles.note}>{t('why.days')} · {t('hero.freeFromHome')} {formatPrice(FREE_SHIPPING_FROM)} · {t('footer.tracking')}</p>
          </section>
          <section>
            <h4 className={styles.head}><Icon d={INFO} />{t('footer.service')}</h4>
            <nav className={styles.links}>
              {SERVICE.map(([href, label]) => <Link key={label} href={href}>{label}</Link>)}
            </nav>
          </section>
          <section>
            <h4 className={styles.head}><Icon d={INFO} />Webshop</h4>
            <nav className={styles.links}>
              {COMPANY.map(([href, label]) => <Link key={label} href={href}>{label}</Link>)}
              <ConsentPreferencesButton className={styles.linkButton} />
            </nav>
          </section>
        </div>

        <div className={styles.legal}>
          <p>
            {t('footer.operatedBy')} {SITE_CONFIG.fullName}, {SITE_CONFIG.address.street}, {SITE_CONFIG.address.postal} {SITE_CONFIG.address.city}{MARKET.id === 'nl' ? '' : `, ${t('footer.netherlands')}`} (KvK {SITE_CONFIG.kvk}
            {isBtwConfigured() ? ` · ${t('footer.vatId')} ${SITE_CONFIG.btw}` : ''}).{MARKET.id === 'nl' && ' De mobiele sleutelservice is van Autosleutel24 (KvK 42123555).'}
          </p>
          <p>{t('footer.pricesInclVat')}{MARKET.id === 'de' && <> {t('dh.plus')} <Link href={`/${slug('verzending-en-retour')}`}>{t('dh.shipping')}</Link></>}{MARKET.id === 'nl' && <> · <a href={SITE_CONFIG.social.facebook} target="_blank" rel="noopener noreferrer">Facebook</a> · <a href={SITE_CONFIG.social.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></>}</p>
        </div>
      </div>
    </footer>
  );
}
