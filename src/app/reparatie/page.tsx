import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { withBase } from '@/lib/base';
import { SHIPPING_COST, FREE_SHIPPING_FROM, SHIPPING_COST_BE, FREE_SHIPPING_FROM_BE, SHIP_COUNTRIES, formatPrice } from '@/lib/money';
import { REPAIR_VS_TRANSFER, SERVICE_SURCHARGE } from '@/lib/services';
import { getShopProducts } from '@/lib/shopCatalog';
import { slugify } from '@/lib/utils';
import RepairFunnel from './RepairFunnel';
import VideoShelf from '@/components/webshop/ExplainerVideo';
import s from './page.module.css';

/*
 * The landing page for a broken key (ads link here, with ?merk= for one make):
 * make, housing, cutting yes or no, total, basket.
 *
 * The order puts the housing in the basket with the service 'repair' (or
 * 'repair_and_cut'), the same choice the product page of a housing offers. Every
 * amount stands next to the total and the button names the service. Cutting is
 * never pre-ticked. The repair is a service, so it may not be in the Merchant
 * Center feed, not even bundled: only the housing is, at its own price.
 *
 * The address is printed here and not only in the mail: a German customer has to
 * know before ordering that the key travels to the Netherlands at his own cost.
 */
export const dynamic = 'force-dynamic';

const URL_PATH = `/${slug('reparatie')}`;
const PAGE_URL = `${SITE_CONFIG.domain}${URL_PATH}`;
/** The query key is as public as the path: /schluessel-reparatur?marke=bmw. */
const MAKE_PARAM = slug('merk');
const ANCHOR = MARKET.id === 'de' ? 'gehaeuse' : 'behuizing';

export const metadata: Metadata = {
  title: { absolute: `${t('repair.meta.title')} | ${MARKET.brandName}` },
  description: `${t('repair.meta.desc')} ${t('repair.price')} ${formatPrice(SERVICE_SURCHARGE.repair)}.`,
  alternates: { canonical: PAGE_URL },
};

const JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('crumb.shop'), item: SITE_CONFIG.domain },
      { '@type': 'ListItem', position: 2, name: t('link.repair'), item: PAGE_URL },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: t('repair.meta.title'),
    description: t('repair.meta.desc'),
    url: PAGE_URL,
    provider: { '@type': 'Organization', name: SITE_CONFIG.fullName },
    areaServed: { '@type': 'Country', ...MARKET.areaServed },
    offers: { '@type': 'Offer', price: SERVICE_SURCHARGE.repair.toFixed(2), priceCurrency: 'EUR', url: PAGE_URL },
  },
];

export default async function RepairPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const merk = (await searchParams)[MAKE_PARAM];
  // The category also holds loose covers, rubber pads and key heads; those are not a housing to move a key into.
  const housings = (await getShopProducts()).filter((p) => p.category === 'behuizingen' && p.inStock && p.buttons && p.price != null && p.price >= 5);

  const makes = [...new Set(housings.flatMap((p) => p.makes ?? []))].sort((a, b) => a.localeCompare(b, MARKET.htmlLang));
  const make = makes.find((m) => slugify(m) === merk);
  const shown = make ? housings.filter((p) => p.makes?.includes(make)).sort((a, b) => a.price! - b.price!) : [];
  const { street, postal, city } = SITE_CONFIG.address;

  const photo = (make ? shown : housings).find((p) => p.image && p.cleanPhoto !== false && p.makes?.includes(make ?? 'Volkswagen'));

  return (
    <div className={s.page}>
      {JSON_LD.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />)}
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.heroGrid}`}>
          <div>
            <nav className={s.crumbs} aria-label={MARKET.id === 'de' ? 'Brotkrumennavigation' : 'Kruimelpad'}><Link href="/">{t('crumb.shop')}</Link> › <span>{t('link.repair')}</span></nav>
            <h1>{make ? `${make}-${t('repair.h1.make')}` : t('repair.h1')} {t('repair.h1.rest')}</h1>
            <p className={s.lead}>{t('repair.lead')}</p>
            <p className={s.price}>{t('repair.price')} <b>{formatPrice(SERVICE_SURCHARGE.repair)}</b> {t('repair.pricePlus')}</p>
            <a className={s.cta} href={`#${ANCHOR}`}>{t(make ? 'repair.ctaHousing' : 'repair.ctaMake')}</a>
            <ul className={s.proof}>
              {/* The Google rating belongs to the Dutch shop's profile, so the German page does not show it. */}
              {MARKET.id === 'nl' && <li><a href={SITE_CONFIG.social.google} target="_blank" rel="noopener noreferrer">★ {SITE_CONFIG.rating.replace('.', ',')} op Google ({SITE_CONFIG.reviewCount} reviews)</a></li>}
              {SERVICE_SURCHARGE.repair >= FREE_SHIPPING_FROM && <li>{t('repair.freeBack')}</li>}
              <li>{t('repair.pay')}</li>
            </ul>
          </div>
          {photo && (
            <figure className={s.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.image!} alt={photo.titleNl} width={320} height={320} />
            </figure>
          )}
        </div>
      </section>

      <div className={s.wrap}>
        <section id={ANCHOR}>
          <RepairFunnel
            makes={makes.map((name) => ({ name, slug: slugify(name) }))}
            make={make ? slugify(make) : ''}
            items={shown.map((p) => ({ slug: p.slug, href: `/${slug('product')}/${p.urlSlug}`, name: p.titleNl, image: p.image || withBase('/images/product-placeholder.svg'), buttons: p.buttons!, price: p.price! }))}
            whatsapp={WHATSAPP_URL}
          />
        </section>

        <section>
          <h2>{t('repair.how')}</h2>
          <ol className={s.steps}>
            <li><b>{t('repair.s1.t')}</b>{t('repair.s1')}</li>
            <li><b>{t('repair.s2.t')}</b>{t('repair.s2')}</li>
            <li><b>{t('repair.s3.t')}</b>{t('repair.s3')}</li>
          </ol>
        </section>

        <section>
          <h2>{t('repair.addr.t')}</h2>
          <p className={s.note}>
            {t('repair.addr')}<br />
            <strong>{SITE_CONFIG.fullName}, {street}, {postal} {city}, {t('footer.netherlands')}</strong><br />
            {t('repair.addr.2')}
          </p>
        </section>

        <section className={s.two}>
          <div>
            <h2>{t('repair.fix.t')}</h2>
            <ul>
              <li>{t('repair.fix.1')}</li>
              <li>{t('repair.fix.2')}</li>
              <li>{t('repair.fix.3')}</li>
            </ul>
            <p>{t('repair.fix.p')}</p>
          </div>
          <div>
            <h2>{t('repair.photo.t')}</h2>
            <ul>
              <li>{t('repair.photo.1')}</li>
              <li>{t('repair.photo.2')}</li>
              <li>{t('repair.photo.3')}</li>
            </ul>
            <p>{t('repair.photo.p')}</p>
            <a className={s.wa} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t('repair.photo.cta')}</a>
          </div>
        </section>

        <section className={s.faq}>
          <h2>{t('repair.faq')}</h2>
          <details><summary>{t('repair.q1')}</summary><p>{t('repair.a1')}</p></details>
          <details><summary>{t('repair.q2')}</summary><p>{t('repair.compare')} <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t('repair.compareLink')}</a>{t('repair.comparePost')}</p></details>
          <details><summary>{t('repair.q3')}</summary><p>{t('repair.a3')}</p></details>
          <details><summary>{t('repair.q4')}</summary><p>{t('repair.transferOnly')} ({formatPrice(SERVICE_SURCHARGE.send_in)}). {REPAIR_VS_TRANSFER}</p></details>
          <details><summary>{t('repair.q5')}</summary><p>
            {t('repair.shipping')} {formatPrice(SHIPPING_COST)}, {t('repair.freeFrom')} {formatPrice(FREE_SHIPPING_FROM)}. {t('repair.a5')}
            {SHIP_COUNTRIES.includes('BE') && ` Naar België ${formatPrice(SHIPPING_COST_BE)}, gratis vanaf ${formatPrice(FREE_SHIPPING_FROM_BE)}.`}
          </p></details>
        </section>

        <VideoShelf first="reparatie" style={{ marginTop: '2.5rem' }} />
      </div>
    </div>
  );
}
