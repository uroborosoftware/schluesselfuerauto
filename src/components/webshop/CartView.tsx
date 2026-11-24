'use client';

import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import PriceNote from './PriceNote';
import React, { useSyncExternalStore, useCallback, useEffect } from 'react';
import Link from 'next/link';
import styles from './CartView.module.css';
import {
  readCart, pruneCart, setQuantity, removeLine, priceCart,
  CART_EVENT, SERVICE_LABEL, type ServiceOption,
} from '@/lib/cart';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/money';
import { track, tagSession } from '@/lib/track';

/**
 * Basket contents.
 *
 * The catalogue is passed in from the server as a slim lookup rather than
 * imported here, so the 2 MB catalogue never reaches the browser bundle.
 */

type Slim = { slug: string; titleNl: string; price: number | null; image: string | null; category: string | null };

let cache: ReturnType<typeof readCart> = [];
let loaded = false;

function subscribe(cb: () => void) {
  const h = () => { cache = readCart(); loaded = true; cb(); };
  window.addEventListener(CART_EVENT, h);
  return () => window.removeEventListener(CART_EVENT, h);
}
function snapshot() {
  if (!loaded) { cache = readCart(); loaded = true; }
  return cache;
}
/*
 * localStorage does not exist during SSR, so the basket is read through an
 * external store rather than an effect + setState.
 *
 * The server snapshot has to be the *same* array every call. Returning a
 * fresh `[]` makes React compare two different references, decide the store
 * changed, and render again — "The result of getServerSnapshot should be
 * cached to avoid an infinite loop", which on a phone shows up as a page that
 * never settles and buttons that do not respond.
 */
const EMPTY: ReturnType<typeof readCart> = [];
const serverSnapshot = () => EMPTY;

export default function CartView({ products }: { products: Slim[] }) {
  const lines = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  // Lines for products that are gone would count in the badge but never show here.
  useEffect(() => pruneCart((slug) => products.some((x) => x.slug === slug)), [products]);

  const lookup = useCallback(
    (slug: string) => {
      const p = products.find((x) => x.slug === slug);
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

              {l.requiresProgramming && l.service === 'product_only' && (
                <div className={styles.warn}>
                  {t('cart.needsProgramming')}{' '}
                  <Link href={`/${slug('product')}/${l.slug}`}>{t('cart.letUsDoIt')}</Link>
                </div>
              )}

              <div className={styles.controls}>
                <label>
                  {t('cart.quantity')}{' '}
                  <select
                    value={l.quantity}
                    onChange={(e) => setQuantity(l.slug, l.service as ServiceOption, Number(e.target.value))}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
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
          <p>{toGo > 0 ? <>{t('cart.toGoPre')} <strong>{formatPrice(toGo)}</strong> {t('cart.toGoPost')}</> : <strong>{t('cart.freeShipReached')}</strong>}</p>
        </div>

        <dl className={styles.totals}>
          <div><dt>{t('cart.subtotal')}</dt><dd>{formatPrice(totals.subtotalInc)}</dd></div>
          <div><dt>{t('cart.shipping')}</dt><dd>{totals.shipping === 0 ? t('cart.free') : formatPrice(totals.shipping)}</dd></div>
          <div className={styles.grand}><dt>{t('cart.total')}</dt><dd>{formatPrice(totals.totalInc)}</dd></div>
          {/* The rate is read from the market, not written out: a German order
              is still charged the Dutch rate below the EU threshold. */}
          <div className={styles.vat}><dt>{t('cart.vatOf')} ({Math.round(MARKET.vatRate * 100)}%)</dt><dd>{formatPrice(totals.totalVat)}</dd></div>
        </dl>
        <PriceNote />

        <Link href={`/${slug('afrekenen')}`} className={styles.primary}>{t('cart.checkout')}</Link>
        <Link href={`/${slug('catalogus')}`} className={styles.secondary}>{t('cart.continue')}</Link>
      </aside>
    </div>
  );
}
