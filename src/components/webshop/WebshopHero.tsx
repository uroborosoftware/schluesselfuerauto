import { t } from '@/i18n';
import { MARKET } from '@/config/market';
import { slug as marketSlug } from '@/config/market';
import { withBase } from '@/lib/base';
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/catalog';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import HeroSearch from './HeroSearch';

/*
 * Above the fold: what fits my car, is it cheaper than the dealer, can I trust
 * them. The search answers the first, the facts row the other two. The image
 * is a composite of keys we actually sell, not a stock picture.
 */
const QUICK: [string, string][] = [
  ['behuizingen', t('kind.shell')],
  ['afstandsbedieningen', t('kind.remoteKey')],
  ['smart-keys', t('kind.smartKey')],
  ['batterijen', t('menu.batteries')],
];

/** `count`: products for sale right now, from the merged catalogue — never a rounded-up number. */
export default function WebshopHero({ count }: { count: number }) {
  return (
    <section className="webshop-hero">
      <div className="container webshop-hero-inner">
        <div className="webshop-hero-content">
          <p className="webshop-hero-kicker">{count.toLocaleString(MARKET.inLanguage)} {t('hero.kicker')}<span className="webshop-hero-kicker-more"> · {t('hero.kickerMore')}</span></p>
          <h1 className="webshop-hero-title">{t('hero.title')}</h1>
          <p className="webshop-hero-subtitle">{t('hero.subtitle')}</p>

          <HeroSearch />

          <div className="webshop-hero-quick">
            <span>{t('hero.orPick')}</span>
            {QUICK.map(([slug, label]) => <Link key={slug} href={`/${marketSlug('categorie')}/${slug}`}>{label}</Link>)}
          </div>

          <ul className="webshop-hero-facts">
            {/* The Google profile is the Dutch key service's; it says nothing about this shop abroad. */}
            {MARKET.id === 'nl' && <li><strong>★ {SITE_CONFIG.rating.replace('.', ',')}</strong> op Google</li>}
            <li>{t('home.inHouse')}</li>
            <li>{t('hero.freeFrom')} {formatPrice(FREE_SHIPPING_FROM)}</li>
            <li>{t('home.cooling')}</li>
          </ul>
        </div>

        <div className="webshop-hero-visual">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="webshop-hero-badge">
            <strong>{t('hero.freeAdvice')}</strong>
            <span>{t('hero.sendPhoto')}</span>
          </a>
          <Image
            src={withBase('/images/brand/hero-monteur-wijst.webp')}
            alt={t('hero.imgAlt')}
            width={1000}
            height={1250}
            priority
            sizes="(max-width: 767px) 1px, 560px"
          />
        </div>
      </div>
    </section>
  );
}
