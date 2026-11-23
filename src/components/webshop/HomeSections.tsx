import { slug, slug as marketSlug } from '@/config/market';
import { t } from '@/i18n';
import { PAYMENT_METHODS } from '@/lib/payments';
import { withBase } from '@/lib/base';
import React from 'react';
import Link from 'next/link';
import { existsSync } from 'fs';
import path from 'path';
import ProductCard from '@/components/webshop/ProductCard';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/catalog';
import { slugify } from '@/lib/utils';
import { WHATSAPP_URL } from '@/config/site.config';
import type { getShopProducts } from '@/lib/shopCatalog';
import s from './HomeSections.module.css';

type Products = Awaited<ReturnType<typeof getShopProducts>>;

/* Every promise here is one the shop already makes elsewhere: 2-3 days, Mollie's methods, BW 6:230o. */
const TRUST = [
  { icon: 'truck', title: t('home.delivery'), text: `${t('shop.freeShippingFrom')} ${formatPrice(FREE_SHIPPING_FROM)}` },
  { icon: 'chat', title: t('home.whatsapp'), text: t('home.whatsapp.t') },
  { icon: 'lock', title: t('shop.securePayment'), text: PAYMENT_METHODS.slice(0, 3).map((m) => m.label).join(', ') },
  { icon: 'return', title: t('home.cooling'), text: t('home.cooling.t') },
];

const ICON: Record<string, React.ReactNode> = {
  truck: <><rect x="1" y="6" width="14" height="10" rx="1" /><path d="M15 9h4l3 3v4h-7" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.3A8 8 0 1 1 21 12z" />,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  return: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
};
const Icon = ({ name }: { name: string }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[name]}</svg>
);

export function HomeTrust() {
  return (
    <section className={s.trust} aria-label="Waarom bij ons bestellen">
      <div className={`container ${s.trustGrid}`}>
        {TRUST.map((t) => (
          <div key={t.title} className={s.trustCard}>
            <span className={s.trustIcon}><Icon name={t.icon} /></span>
            <div><strong>{t.title}</strong><span>{t.text}</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}

const hasPhoto = (slug: string) => existsSync(path.join(process.cwd(), 'public/images/brands', `${slug}.webp`));

/** Makes people drive, with a real photo of the car and how many parts we can ship for it now. */
export function HomeBrands({ products }: { products: Products }) {
  const count = new Map<string, number>();
  for (const p of products) for (const m of new Set(p.makes)) count.set(m, (count.get(m) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1]).filter(([m]) => hasPhoto(slugify(m))).slice(0, 16);
  if (!top.length) return null;
  return (
    <section className={s.section}>
      <div className="container">
        <div className={s.head}>
          <h2>{t('home.searchByMake')}</h2>
          <Link href={`/${slug('merken')}`}>{t('home.allBrands')}</Link>
        </div>
        <div className={s.brandRow}>
          {top.map(([make, n]) => (
            <Link key={make} href={`/${slug('merk')}/${slugify(make)}`} className={s.brandCard}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={withBase(`/images/brands/${slugify(make)}.webp`)} alt={`${make} auto`} width={320} height={200} loading="lazy" />
              <strong>{make}</strong>
              <span>{n} onderdelen</span>
            </Link>
          ))}
        </div>
        <p className={s.credit}>Foto&apos;s: Wikimedia Commons (CC BY / CC BY-SA), bewerkt — <Link href={`/${slug('merken')}#fotos`}>bronvermelding</Link></p>
      </div>
    </section>
  );
}

/** Our own van and workshop, next to the keys people buy most: the shop and the service in one block. */
export function HomeFavorites({ products }: { products: Products }) {
  if (products.length < 3) return null;
  return (
    <section className={s.section}>
      <div className="container">
        <div className={s.head}>
          <h2>{t('home.mostChosen')}</h2>
          <Link href={`/${slug('catalogus')}`}>{t('home.viewAll')}</Link>
        </div>
        <div className={s.fav}>
          <div className={s.favHero}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase("/images/gallery/autosleutel_specialist_mobiele_werkplaats_utrecht_leidsche_rijn.webp")} alt="Onze mobiele werkplaats met sleutelapparatuur" loading="lazy" />
            <div className={s.favText}>
              <span className={s.kicker}>Liever niet zelf doen?</span>
              <strong>Wij programmeren uw nieuwe sleutel ook</strong>
              <p>Kies bij de sleutel “Monteur aan huis”: wij komen naar uw auto, frezen de sleutel en leren hem in.</p>
              <a href={`${WHATSAPP_URL}?text=${encodeURIComponent('Hallo, ik wil een sleutel laten programmeren.')}`} target="_blank" rel="noopener noreferrer" className={s.favBtn}>WhatsApp ons</a>
            </div>
          </div>
          <div className={s.favGrid}>
            {products.slice(0, 6).map((p) => (
              <ProductCard key={p.slug} slug={p.slug} urlSlug={p.urlSlug} title={p.titleNl} category={p.category ?? ''} price={formatPrice(p.price)} amount={p.price} categorySlug={p.category} img={p.image ?? withBase('/images/product-placeholder.svg')} inStock={p.inStock} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const GUIDES = [
  { href: `/${marketSlug('merken')}`, img: withBase('/images/blog/autosleutel-kenteken-1.webp'), tag: 'Uitleg', title: 'Welke sleutel past op mijn auto?', text: 'Kies merk, model en bouwjaar — of zoek op kenteken.' },
  { href: '/offerte', img: withBase('/images/gallery/autosleutel_volkswagen_golf_reservesleutel_maarssen.webp'), tag: 'Service', title: 'Niet gevonden? Wij zoeken het voor u', text: 'Binnen één werkdag een prijs, vrijblijvend.' },
  { href: `/${marketSlug('verzending-en-retour')}`, img: withBase('/images/gallery/autosleutel_toyota_corolla_reservesleutel_zeist.webp'), tag: 'Info', title: 'Verzending, retour en garantie', text: 'Zo werkt bestellen, terugsturen en garantie.' },
];

export function HomeGuides() {
  return (
    <section className={s.section}>
      <div className="container">
        <div className={s.head}><h2>Handig om te weten</h2></div>
        <div className={s.guides}>
          {GUIDES.map((g) => (
            <Link key={g.href} href={g.href} className={s.guide}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.img} alt="" loading="lazy" />
              <div>
                <span className={s.tag}>{g.tag}</span>
                <strong>{g.title}</strong>
                <p>{g.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

