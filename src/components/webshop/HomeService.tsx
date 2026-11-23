import { t } from '@/i18n';
import { slug, MARKET } from '@/config/market';
import Link from 'next/link';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/money';
import { withBase } from '@/lib/base';
import { WHATSAPP_URL } from '@/config/site.config';
import s from './HomeService.module.css';

/*
 * The people side of the shop, in the style of the big service retailers:
 * photo cards ("waarom bij ons") and two service banners.
 *
 * The photos are AI-generated brand images of a fictional technician. They
 * illustrate the service; they are never presented as a named employee and
 * never placed next to a review.
 */

const MAIN_SITE = 'https://www.autosleutel24.nl';

// The technician and the Dutch key service are not on sale abroad (MARKET.unavailableServices).
const HAS_TECH = !MARKET.unavailableServices.includes('mobile_tech');

const WHY: { img: string; alt: string; title: string; text: string; cta: string; href: string; external?: boolean }[] = [
  HAS_TECH
    ? {
        img: '/images/brand/monteur-inleren-bij-auto.webp',
        alt: 'Monteur leert een nieuwe autosleutel in bij de auto',
        title: t('home.taughtBySpecialist'),
        text: 'Kies bij uw bestelling voor inleren door onze monteur: bij u aan huis of uw sleutel opgestuurd. Dan weet u zeker dat hij werkt.',
        cta: t('home.taughtCta'),
        href: `${MAIN_SITE}/diensten/autosleutel-bijmaken`,
        external: true,
      }
    : {
        img: '/images/brand/monteur-inleren-bij-auto.webp',
        alt: t('why.fit.alt'),
        title: t('home.plateCheck'),
        text: t('why.fit.text'),
        cta: t('home.allBrands'),
        href: `/${slug('merken')}`,
      },
  {
    img: '/images/brand/bestelling-inpakken.webp',
    alt: t('why.ship.alt'),
    title: t('home.inHouse'),
    text: `${t('why.ship.text1')} ${formatPrice(FREE_SHIPPING_FROM)}${t('why.ship.text2')}`,
    cta: t('home.shipCta'),
    href: `/${slug('verzending-en-retour')}`,
  },
  {
    img: '/images/brand/advies-whatsapp.webp',
    alt: t('why.photo.alt'),
    title: t('home.doubtPhoto'),
    text: t('why.photo.text'),
    cta: t('home.photoCta'),
    href: WHATSAPP_URL,
    external: true,
  },
];

export function HomeWhyUs() {
  return (
    <section className={s.section}>
      <div className="container">
        <h2 className={s.h2}>{t('home.why')} {MARKET.brandName}</h2>
        <div className={s.why}>
          {WHY.map((w) => {
            const body = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withBase(w.img)} alt={w.alt} loading="lazy" width={1400} height={930} />
                <div className={s.whyBody}>
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                  <span className={s.link}>{w.cta} <span aria-hidden="true">›</span></span>
                </div>
              </>
            );
            return w.external ? (
              <a key={w.title} href={w.href} {...(w.href.includes("wa.me") && { target: "_blank", rel: "noopener noreferrer" })} className={s.card}>{body}</a>
            ) : (
              <Link key={w.title} href={w.href} className={s.card}>{body}</Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const BANNERS = [
  {
    img: '/images/brand/monteur-bus.webp',
    alt: 'Monteur stapt uit de servicebus',
    title: 'Monteur aan huis',
    sub: 'Wij komen naar u toe.',
    cta: 'Bekijk de sleutelservice',
    href: `${MAIN_SITE}/`,
  },
  {
    img: '/images/brand/monteur-sleutel-overhandigen.webp',
    alt: 'Monteur overhandigt een nieuwe autosleutel aan een klant',
    title: 'Sleutel kwijt',
    sub: 'Ter plekke een nieuwe.',
    cta: 'Lees hoe het werkt',
    href: `${MAIN_SITE}/autosleutel-kwijt`,
  },
];

export function HomeServiceBanners() {
  if (!HAS_TECH) return null;
  return (
    <section className={s.section}>
      <div className={`container ${s.banners}`}>
        {BANNERS.map((b) => (
          <a key={b.title} href={b.href} className={s.banner}>
            <div className={s.bannerText}>
              <strong className={s.bannerTitle}>{b.title}<span className={s.dot}>.</span></strong>
              <span className={s.bannerSub}>{b.sub}</span>
              <span className={s.bannerCta}><span aria-hidden="true">›</span> {b.cta}</span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase(b.img)} alt={b.alt} loading="lazy" width={1400} height={930} />
          </a>
        ))}
      </div>
    </section>
  );
}
