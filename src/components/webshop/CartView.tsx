'use client';

import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import PriceNote from './PriceNote';
import React, { useCallback, useEffect } from 'react';
import Link from 'next/link';
import styles from './CartView.module.css';
import DeliveryPromise from './DeliveryPromise';
import { SERVICE_NEEDS } from '@/lib/services';
import {
  pruneCart, clampCart, setQuantity, removeLine, priceCart,
  SERVICE_LABEL, SECOND_KEY_PERCENT, onlyLoose, LOOSE_REFUSAL, servicesFor, type ServiceOption,
} from '@/lib/cart';
import { useCart } from '@/lib/useCart';
import type { CartProduct } from '@/lib/shopCatalog';
import { formatPrice, FREE_SHIPPING_FROM, SHIP_COUNTRIES } from '@/lib/money';
import { track, tagSession } from '@/lib/track';

/**
 * Basket contents.
 *
 * The catalogue is passed in from the server as a slim lookup rather than
 * imported here, so the 2 MB catalogue never reaches the browser bundle.
 */

export default function CartView({ products, onCheckout, onContinue }: {
  products: CartProduct[];
  /** In the side panel: the next step and the way back are on the same page. */
  onCheckout?: () => void;
  onContinue?: () => void;
}) {
  const lines = useCart();

  // Lines for products that are gone would count in the badge but never show here.
  useEffect(() => pruneCart((id) => products.some((x) => x.slug === id && x.price != null)), [products]);
  // Never more in the basket than there is: the order API would refuse it at the very last step.
  useEffect(() => clampCart((id) => products.find((x) => x.slug === id)?.stock), [products, lines]);

  const lookup = useCallback(
    (id: string) => {
      const p = products.find((x) => x.slug === id);
      return p
        ? { titleNl: p.titleNl, price: p.price, image: p.image, category: p.category }
        : undefined;
    },
    [products]
  );

  const totals = priceCart(lines, lookup);
  const shown = totals.lines.length;
  useEffect(() => {
    if (shown) { track('view_cart', { value: totals.totalInc, items: totals.lines.map((l) => ({ item_id: l.slug, item_name: l.title, item_variant: l.service, quantity: l.quantity, price: Math.round((l.lineTotal / l.quantity) * 100) / 100 })) }); tagSession('step', 'cart'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  if (!totals.lines.length) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>{t('cart.empty.title')}</p>
        <p className={styles.emptyText}>{t('cart.empty.text')}</p>
        <Link href={`/${slug('catalogus')}`} className={styles.primary}>{t('shop.toCatalogue')}</Link>
      </div>
    );
  }

  const stockInfo = (id: string) => products.find((x) => x.slug === id);
  const soldOut = (id: string) => { const p = stockInfo(id); return !!p && (!p.inStock || p.stock === 0); };
  /** How many of this line may be chosen: the stock, minus what other lines of the same product hold. */
  const maxFor = (id: string, service: string, quantity: number) => {
    const stock = stockInfo(id)?.stock;
    if (stock == null) return Math.max(quantity, 10);
    const others = totals.lines.filter((x) => x.slug === id && x.service !== service).reduce((n, x) => n + x.quantity, 0);
    return Math.max(quantity, Math.min(10, stock - others));
  };
  const looseAlone = onlyLoose(totals.lines);
  const blocked = looseAlone || totals.lines.some((l) => soldOut(l.slug));

  // Where free shipping differs per country, say which one this is about.
  const inCountry = SHIP_COUNTRIES.length > 1 ? ` in ${MARKET.areaServed.name}` : '';
  const toGo = Math.max(0, FREE_SHIPPING_FROM - totals.subtotalInc);
  const progress = Math.min(100, Math.round((totals.subtotalInc / FREE_SHIPPING_FROM) * 100));

  return (
    <div className={styles.grid}>
      <ul className={styles.lines}>
        {totals.lines.map((l) => (
          <li key={`${l.slug}-${l.service}`} className={styles.line}>
            <div className={styles.thumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.image && <img src={l.image} alt="" width={78} height={78} />}
            </div>

            <div className={styles.body}>
              <Link href={`/${slug('product')}/${l.slug}`} className={styles.name}>{l.title}</Link>
              <div className={styles.service}>
                {SERVICE_LABEL[l.service]}
                {l.serviceSurcharge > 0 && ` — ${formatPrice(l.serviceSurcharge)}`}
              </div>

              {l.discount > 0 && <div className={styles.saved}>{SECOND_KEY_PERCENT}{t('cart.secondKey')}: − {formatPrice(l.discount)}</div>}

              {l.requiresProgramming && l.service === 'product_only' && (
                <div className={styles.warn}>
                  {t('cart.notLearned')}
                  {/* Only where this market sells a service for it: in Germany nobody comes to programme a loose transponder. */}
                  {servicesFor(stockInfo(l.slug)?.category).length > 1 && <> <Link href={`/${slug('product')}/${l.slug}`}>{t('cart.letUsDoIt')}</Link></>}
                </div>
              )}

              {soldOut(l.slug) && (
                <div className={styles.warn} role="alert">
                  {t('cart.soldOut')}
                </div>
              )}

              <div className={styles.controls}>
                <label>
                  {t('cart.quantity')}{' '}
                  <select
                    value={l.quantity}
                    onChange={(e) => setQuantity(l.slug, l.service as ServiceOption, Number(e.target.value))}
                  >
                    {Array.from({ length: maxFor(l.slug, l.service, l.quantity) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
                {stockInfo(l.slug)?.stock != null && !soldOut(l.slug) && maxFor(l.slug, l.service, l.quantity) < 10 && l.quantity >= maxFor(l.slug, l.service, l.quantity) && (
                  <span>{t('shop.onlyInStock')}: {stockInfo(l.slug)!.stock}</span>
                )}
                <button type="button" className={styles.remove} onClick={() => removeLine(l.slug, l.service as ServiceOption)}>
                  {t('cart.remove')}
                </button>
              </div>
            </div>

            <div className={styles.lineTotal}>{formatPrice(l.lineTotal)}</div>
          </li>
        ))}
      </ul>

      <aside className={styles.summary}>
        <h2 className={styles.h2}>{t('cart.summary')}</h2>

        <div className={styles.freeShip}>
          <div className={styles.bar} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={t('cart.freeShipProgress')}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <p>{toGo > 0 ? <>{t('cart.toGoPre')} <strong>{formatPrice(toGo)}</strong> {t('cart.toGoPost')}{inCountry}</> : <strong>{t('cart.freeShipReached')}{inCountry}</strong>}</p>
        </div>

        <dl className={styles.totals}>
          <div><dt>{t('cart.subtotal')}</dt><dd>{formatPrice(totals.subtotalInc)}</dd></div>
          <div><dt>{t('cart.shipping')}</dt><dd>{totals.shipping === 0 ? t('cart.free') : formatPrice(totals.shipping)}</dd></div>
          <div className={styles.grand}><dt>{t('cart.total')}</dt><dd>{formatPrice(totals.totalInc)}</dd></div>
          {totals.discountInc > 0 && <div className={styles.saved}><dt>{t('cart.saved')}</dt><dd>{formatPrice(totals.discountInc)}</dd></div>}
          {/* The rate is read from the market, not written out: a German order
              is still charged the Dutch rate below the EU threshold. */}
          <div className={styles.vat}><dt>{t('cart.vatOf')} ({Math.round(MARKET.vatRate * 100)}%)</dt><dd>{formatPrice(totals.totalVat)}</dd></div>
        </dl>
        <PriceNote />
        {/* The delivery date, where the customer decides whether to go on. The same calculation as on the product page. */}
        <p className={styles.delivery}><DeliveryPromise inStock={!blocked} oldKey={totals.lines.some((l) => SERVICE_NEEDS[l.service].oldKey)} /></p>

        {blocked
          ? <p role="alert">{looseAlone ? LOOSE_REFUSAL : t('cart.blocked')}</p>
          : onCheckout
            ? <button type="button" className={styles.primary} onClick={onCheckout}>{t('cart.checkout')}</button>
            : <Link href={`/${slug('afrekenen')}`} className={styles.primary}>{t('cart.checkout')}</Link>}
        {onContinue
          ? <button type="button" className={styles.secondary} onClick={onContinue}>{t('cart.continue')}</button>
          : <Link href={`/${slug('catalogus')}`} className={styles.secondary}>{t('cart.continue')}</Link>}
      </aside>
    </div>
  );
}
