'use client';
import { MARKET, slug as marketSlug } from '@/config/market';
import { t } from '@/i18n';
import PriceNote from './PriceNote';
import { CORE_PROVINCES } from '@/lib/serviceArea';
import WhatWeNeed from './WhatWeNeed';
import DeliveryPromise from './DeliveryPromise';
import { PAYMENT_METHODS } from '@/lib/payments';
import { LOGOS } from '@/components/webshop/PaymentMethods';
import { withBase } from '@/lib/base';
import { formatPrice, FREE_SHIPPING_FROM, SHIPPING_COST } from '@/lib/money';
import React, { useState } from 'react';
import {
  addToCart,
  servicesFor,
  SERVICE_SURCHARGE,
  SERVICE_LABEL,
  SERVICE_DESCRIPTION,
  SERVICE_NEEDS,
  type ServiceOption,
} from '@/lib/cart';
import Link from 'next/link';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import styles from './ProductBuyBox.module.css';

/**
 * The note under the description depends on what the product is.
 *
 * A single hard-coded paragraph used to tell every visitor that "dit is alleen
 * een sleutelbehuizing en bevat geen interne elektronica, transponder of
 * batterij" — printed underneath complete remote keys, transponders and
 * circuit boards alike. On a complete key it is simply false, and it is the
 * one line that decides whether someone buys the part or not.
 */
const CATEGORY_NOTE: Record<string, string> = {
  behuizingen: t('buy.note.shell'),
  printplaten: t('buy.note.pcb'),
  sleutelbaarden: t('buy.note.blade'),
  transponders: t('buy.note.transponder'),
  noodsleutels: t('buy.note.emergency'),
  afstandsbedieningen: t('buy.note.remote'),
  'smart-keys': t('buy.note.smart'),
  'universal-remotes': t('buy.note.universal'),
};

/** Categories that ship with a battery in the box (see boxContents in ProductAccordions): BattG § 18 notice. */
const BATTERY_CATEGORIES = new Set(['batterijen', 'afstandsbedieningen', 'smart-keys', 'universal-remotes']);

export default function ProductBuyBox({ title, subtitle, brand, price, oldPrice, description, slug, category, inStock = true, rating = 0, reviewCount = 0 }: { title: string, subtitle?: string, brand?: string, price: number, oldPrice: number, description?: string, slug?: string, needsProgramming?: boolean, category?: string, inStock?: boolean, rating?: number, reviewCount?: number }) {
  const services = servicesFor(category);
  // Frezen and overzetten are two separate jobs (tick one or both); a technician visit does everything.
  const [cut, setCut] = useState(false);
  const [send, setSend] = useState(false);
  const [tech, setTech] = useState(false);
  const purchaseType: ServiceOption = tech ? 'mobile_tech' : cut && send ? 'cut_and_send' : cut ? 'cut_only' : send ? 'send_in' : 'product_only';
  const [added, setAdded] = useState(false);
  const [openPanel, setOpenPanel] = useState<'description' | null>('description');

  const handleAdd = () => {
    if (!slug || !inStock) return;
    addToCart(slug, purchaseType, { name: title, price, category, brand });
    setAdded(true);
  };

  // One place for the service fee: the basket and the checkout charge
  // SERVICE_SURCHARGE, so the number printed here is the number charged.
  const servicePriceTotal = price + SERVICE_SURCHARGE[purchaseType];
  const note = category ? CATEGORY_NOTE[category] : undefined;
  // A crossed-out price only when there genuinely is one to point at.
  const hasReference = purchaseType === 'product_only' && oldPrice > price;

  return (
    <div className={styles.box}>
      <div className={styles.head}>
        {brand && (
          <Link href={`/${marketSlug('catalogus')}?manufacturer=${encodeURIComponent(brand)}`} className={styles.brand}>
            {t('buy.allFrom')} {brand}
          </Link>
        )}
        {reviewCount > 0 && (
          <a href="#reviews" className={styles.rating} aria-label={`${rating.toFixed(1).replace('.', ',')} ${t('rev.outOf5')}, ${reviewCount} ${t('rev.reviews')}`}>
            <span className={styles.ratingStars} style={{ ['--fill' as string]: `${(rating / 5) * 100}%` }} aria-hidden="true">★★★★★</span>
            <span className={styles.ratingCount}>({reviewCount})</span>
          </a>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>

      <div className={`${styles.stock} ${inStock ? '' : styles.soldOut}`}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          {inStock ? <polyline points="20 6 9 17 4 12" /> : <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>}
        </svg>
        <DeliveryPromise inStock={inStock} />
      </div>

      <hr className={styles.rule} />


      <div className={styles.priceRow}>
        <span className={styles.price}>{formatPrice(servicePriceTotal)}</span>
        {hasReference && <span className={styles.oldPrice}>{formatPrice(oldPrice)}</span>}
        {MARKET.id !== 'de' && <span className={styles.vat}>{t('buy.inclVat')}</span>}
      </div>
      {/* PAngV: VAT, shipping link, Lieferzeit and (for packs) the Grundpreis next to the price. */}
      <PriceNote title={title} price={purchaseType === 'product_only' ? price : null} delivery />
      {MARKET.id === 'de' && category && BATTERY_CATEGORIES.has(category) && (
        <p className={styles.shipNote}>
          {t('dh.batt.note')} <Link href="/batteriegesetz">{t('dh.batt.link')}</Link>
        </p>
      )}

      {/* Offer and payment rows, the way the big shops list them under the price. Only real offers. */}
      <div className={styles.rows}>
        <div className={styles.row}>
          <svg className={styles.tag} width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .5.2 1 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8ZM6.5 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" /></svg>
          <span>
            {servicePriceTotal >= FREE_SHIPPING_FROM
              ? <><b className={styles.benefit}>✓ {t('buy.freeShipYes')}</b> {t('buy.onThisOrder')}</>
              : <>{t('cart.toGoPre')} <b className={styles.offer}>{formatPrice(FREE_SHIPPING_FROM - servicePriceTotal)}</b> {t('cart.toGoPost')} <span className={styles.shipNote}>({t('buy.shippingIs')} {formatPrice(SHIPPING_COST)})</span></>}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.payLogos} aria-hidden="true">
            {PAYMENT_METHODS.flatMap((m) => LOGOS[m.id] ?? []).map((l) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={l.id} src={withBase(`/images/logos/${l.id}.svg`)} alt="" />
            ))}
          </span>
          <span>{t('shop.securePaymentWith')} {PAYMENT_METHODS.map((m) => m.label).join(', ').replace(/, ([^,]*)$/, ` ${t('shop.listOr')} $1`)}</span>
        </div>
      </div>

      {services.length > 1 && (
        <div className={styles.services}>
          <h3 className={styles.h3}>{t('buy.whatToDo')} <span className={styles.h3Sub}>{t('buy.whatToDo.sub')}</span></h3>
          <div className={styles.serviceList}>
            {([
              ['cut_only', cut, (v: boolean) => { setCut(v); if (v) setTech(false); }],
              ['send_in', send, (v: boolean) => { setSend(v); if (v) setTech(false); }],
              ['mobile_tech', tech, (v: boolean) => { setTech(v); if (v) { setCut(false); setSend(false); } }],
            ] as [ServiceOption, boolean, (v: boolean) => void][])
              .filter(([option]) => services.includes(option))
              .map(([option, on, set]) => (
                <label key={option} className={`${styles.service} ${on ? styles.serviceChosen : ''}`}>
                  <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
                  <span>
                    <span className={styles.serviceLabel}>{SERVICE_LABEL[option]}</span>
                    <span className={styles.serviceDesc}>{SERVICE_DESCRIPTION[option]}</span>
                  </span>
                  <span className={styles.serviceFee}>+ {formatPrice(SERVICE_SURCHARGE[option])}</span>
                </label>
              ))}
          </div>
          <p className={styles.serviceHint}>
            {purchaseType === 'product_only'
              ? t('buy.nothingTicked')
              : purchaseType === 'cut_and_send'
                ? `${SERVICE_LABEL.cut_and_send}: + ${formatPrice(SERVICE_SURCHARGE.cut_and_send)}`
                : purchaseType === 'mobile_tech'
                  /* NL only: servicesFor() drops mobile_tech in markets that cannot drive to the car. */
                  ? `${t('buy.techIn')} ${CORE_PROVINCES}. ${t('buy.techElsewhere')}`
                  : null}
          </p>

          {(SERVICE_NEEDS[purchaseType].kenteken || SERVICE_NEEDS[purchaseType].oldKey) && (
            <p className={styles.notice}>
              {SERVICE_NEEDS[purchaseType].oldKey ? t('buy.notice.oldKey') : t('buy.notice.vehicle')}
            </p>
          )}
        </div>
      )}

      <WhatWeNeed service={purchaseType} />

      <button id="buy-cta" type="button" className={styles.cta} disabled={!inStock} onClick={handleAdd}>
        {!inStock ? t('shop.soldOut') : added ? t('shop.added') : t('shop.addToCart')}
      </button>
      {added && (
        <Link href={`/${marketSlug('winkelmand')}`} className={styles.toCart}>
          {t('buy.toCart')} →
        </Link>
      )}
      {!inStock && (
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={styles.toCart}>
          {t('buy.askWhenBack')} →
        </a>
      )}

      <div className={styles.panels}>
        <div className={styles.panel}>
          <button
            type="button"
            className={styles.panelToggle}
            onClick={() => setOpenPanel((c) => (c ? null : 'description'))}
            aria-expanded={openPanel === 'description'}
          >
            <h3 className={styles.panelTitle}>{t('buy.description')}</h3>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={openPanel ? styles.chevronOpen : ''} aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <div hidden={openPanel !== 'description'} className={styles.panelBody}>
            {description ? (
              <div className="product-desc-cleaned" dangerouslySetInnerHTML={{ __html: description }} />
            ) : (
              <p>{t('buy.noDescription')}</p>
            )}
            {note && (
              <>
                <div className={styles.noteTitle}>{t('buy.importantInfo')}</div>
                <p className={styles.noteText}>{note}</p>
              </>
            )}
          </div>
        </div>

        {/* Always visible: the reasons to buy from a small shop. Each one is in the terms. */}
        <div className={styles.panel}>
          <h3 className={styles.includesTitle}>{t('buy.withEveryOrder')}</h3>
          <ul className={styles.includes}>
            {[
              [t('buy.usp.returns'), 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'],
              [t('buy.usp.warranty'), 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
              [t('buy.usp.whatsapp'), 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
              [t('home.delivery'), 'M1 3h15v13H1zM16 8h4l3 3v5h-7V8z'],
            ].map(([label, path]) => (
              <li key={label}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={path} /></svg>
                {label}
              </li>
            ))}
          </ul>
          <Link href={`/${marketSlug('verzending-en-retour')}#retour`} className={styles.policyLink}>{t('ship.title')}</Link>
        </div>
      </div>

      <div className={styles.expert}>
        <div className={styles.expertFace}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/autosleutel-bijmaken-utrecht-amsterdam-mobiel.webp")} alt={t('buy.expert.alt')} width={64} height={64} />
          <span>Berkan</span>
        </div>
        <div>
          <h3 className={styles.h3}>{t('buy.expert.title')}</h3>
          <div className={styles.expertSub}>{t('buy.expert.sub')}</div>
          <div className={styles.expertLinks}>
            <a href={`tel:${SITE_CONFIG.phoneTel}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              {SITE_CONFIG.phone}
            </a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
