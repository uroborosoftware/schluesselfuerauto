import { t } from '@/i18n';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/money';
import { GOOGLE_REVIEWS } from '@/data/googleReviews';
import s from './HomeTrustBands.module.css';

const I = ({ d }: { d: string }) => (
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** "Waarom Autosleutel24?": four facts, each one true for every order. */
export function HomeWhyBand() {
  const items = [
    { d: 'M3 7h18v10H3zM7 11h2M11 11h6M7 14h10', title: t('home.plateCheck'), text: t('home.plateCheck.t') },
    { d: 'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', title: t('home.freeShip'), text: `${t('why.from')} ${formatPrice(FREE_SHIPPING_FROM)} · ${t('why.days')}` },
    { d: 'M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3', title: t('home.cooling'), text: t('home.returnsUnused') },
    // No technician drives out abroad (MARKET.unavailableServices): there the fourth fact is the photo advice.
    MARKET.unavailableServices.includes('mobile_tech')
      ? { d: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', title: t('hero.freeAdvice'), text: t('hero.sendPhoto') }
      : { d: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', title: 'Monteur aan huis', text: 'Inleren door een specialist' },
  ];
  return (
    <section className={s.why}>
      <div className={s.wrap}>
        <h2 className={s.title}>{t('home.why2')} {MARKET.brandName}?</h2>
        <ul className={s.whyGrid}>
          {items.map((i) => (
            <li key={i.title}>
              <span className={s.icon}><I d={i.d} /></span>
              <strong>{i.title}</strong>
              <span>{i.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Real Google reviews of our key service, with the rating and a way to the profile. */
export function HomeReviewsBand() {
  // These are Dutch reviews of the Dutch key service; shown abroad they would read as reviews of this shop (§ 5b UWG).
  if (MARKET.id !== 'nl') return null;
  const rating = SITE_CONFIG.rating.replace('.', ',');
  return (
    <section id="reviews" className={s.reviews}>
      <div className={s.wrap}>
        <h2 className={s.title}>{t('home.whatCustomers')}</h2>
        <p className={s.score}>
          <b>{t('home.excellent')}</b> <span className={s.stars} aria-hidden="true">★★★★★</span> <b>{rating}</b> op Google · {SITE_CONFIG.reviewCount} reviews
        </p>
        <ul className={s.reviewGrid}>
          {GOOGLE_REVIEWS.slice(0, 4).map((r) => (
            <li key={r.name}>
              <div className={s.reviewHead}>
                <strong>{r.name}</strong>
                <span className={s.stars} aria-label="5 van 5 sterren">★★★★★</span>
              </div>
              <span className={s.verified}>✓ Google-review</span>
              <p>{r.text}</p>
            </li>
          ))}
        </ul>
        <p className={s.note}>
          Reviews over de sleutelservice van Autosleutel24, letterlijk overgenomen van ons Google-profiel.{' '}
          <a href={SITE_CONFIG.social.google} target="_blank" rel="noopener noreferrer">{t('home.googleReviews')}</a>
        </p>
      </div>
    </section>
  );
}
