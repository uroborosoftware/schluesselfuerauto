'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MARKET, slug as marketSlug } from '@/config/market';
import { t } from '@/i18n';
import { withBase } from '@/lib/base';
import { BUY_EVENT, addBundle, bundlePrice, readCart, removeBundle, servicesFor, type Bundle, type Extra } from '@/lib/cart';
import { formatPrice } from '@/lib/money';
import { CORE_PROVINCES } from '@/lib/serviceArea';
import { SERVICE_NEEDS, offersSecondKey, secondKeyDiscount, secondNoun } from '@/lib/services';
import type { CartProduct } from '@/lib/shopCatalog';
import CartView from './CartView';
import CheckoutForm from './CheckoutForm';
import PriceNote from './PriceNote';
import KeyChooser, { NO_CHOICE, serviceOf } from './KeyChooser';
import WhatWeNeed from './WhatWeNeed';
import styles from './BuyPanel.module.css';

type Step = 'choose' | 'cart' | 'checkout';
const TITLE: Record<Step, string> = { choose: t('pr.title.choose'), cart: t('pr.title.cart'), checkout: t('pr.title.checkout') };

/**
 * From "In winkelmand" to the payment without leaving the product.
 *
 * One full-screen layer with three steps: choose, basket, checkout. On a wide
 * screen the photo stays on the left and shows what has been chosen; on a
 * phone the article is a small card above the choices. The basket and the
 * checkout are the same components as /winkelmand and /afrekenen.
 *
 * Every step is an entry in the browser history, so the phone's back button
 * goes one step back instead of leaving the shop, and someone who returns from
 * the bank finds the step they left.
 */
export default function BuyPanel({ slug, title, image, price, category, brand, stock, battery, loose, pouch, paymentStrip, coupon }: {
  slug: string;
  title: string;
  image: string;
  price: number;
  category: string;
  brand?: string;
  /** null: not tracked. */
  stock: number | null;
  battery: Extra | null;
  /** One cell of that pack. */
  loose: Extra | null;
  pouch: Extra | null;
  /** Rendered on the server. */
  paymentStrip: React.ReactNode;
  /** couponReady() on the server. */
  coupon: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>('choose');
  const [choice, setChoice] = useState(NO_CHOICE);
  // null while loading. CartView drops lines it has no product for, so it must never see an old list.
  const [products, setProducts] = useState<CartProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  // What this visit to the panel put in the basket: going back and choosing again replaces it.
  const added = useRef<Bundle | null>(null);

  const services = servicesFor(category);
  const second = offersSecondKey(category, title, stock);
  const hasChoices = services.length > 1 || !!battery || !!pouch || second;
  const service = serviceOf(choice);
  const bundle: Bundle = { service, quantity: choice.second ? 2 : 1, extras: [choice.battery === 2 && battery, choice.battery === 1 && loose, choice.pouch && pouch].filter((x): x is Extra => !!x) };
  const total = bundlePrice(price, bundle, category);
  const secondSaved = secondKeyDiscount(category, price, 2);
  const needs = SERVICE_NEEDS[service];

  const loadProducts = useCallback(() => {
    setProducts(null);
    setFailed(false);
    const slugs = [...new Set(readCart().map((l) => l.slug))].join(',');
    fetch(withBase(`/api/cart-products?slugs=${encodeURIComponent(slugs)}`))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setProducts)
      .catch(() => setFailed(true));
  }, []);

  /** Shows the step the history entry stands for; no step means closed. */
  const show = useCallback((to: Step | undefined) => {
    if (!to) { dialog.current?.close(); added.current = null; return; }
    setStep(to);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.querySelector('[data-scroll]')?.scrollTo(0, 0);
  }, []);

  const go = useCallback((to: Step) => {
    window.history.pushState({ buyStep: to, buyDepth: (window.history.state?.buyDepth ?? 0) + 1 }, '');
    show(to);
  }, [show]);

  const back = () => window.history.back();
  const close = () => window.history.go(-(window.history.state?.buyDepth ?? 1));

  const put = useCallback((b: Bundle) => {
    if (added.current) removeBundle(slug, added.current);
    addBundle(slug, b, { name: title, price, category, brand });
    added.current = b;
    loadProducts();
    go('cart');
  }, [slug, title, price, category, brand, loadProducts, go]);

  useEffect(() => {
    const onBuy = (e: Event) => {
      if (!hasChoices) { put({ service: 'product_only', quantity: 1, extras: [] }); return; }
      // Only the "2 sleutels" button says this: then the customer has chosen the second key, not we (BW 6:230j).
      if ((e as CustomEvent<{ second?: boolean } | null>).detail?.second) setChoice((c) => ({ ...c, second: true }));
      go('choose');
    };
    const onPop = () => {
      const to = window.history.state?.buyStep as Step | undefined;
      // Forward into the basket, or back from another page: the list may be missing or old.
      if (to && to !== 'choose' && !dialog.current?.open) loadProducts();
      show(to);
    };
    window.addEventListener(BUY_EVENT, onBuy);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener(BUY_EVENT, onBuy);
      window.removeEventListener('popstate', onPop);
    };
  }, [hasChoices, go, put, show, loadProducts]);

  // Back from the bank or a reload: the history entry still says which step it was.
  useEffect(() => {
    if (!window.history.state?.buyStep) return;
    const timer = setTimeout(() => window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state })), 0);
    return () => clearTimeout(timer);
  }, []);

  const picture = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" className={styles.key} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {choice.second && <img src={image} alt="" className={styles.key} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {bundle.extras.map((x) => <img key={x.slug} src={x.image} alt="" className={styles.extra} />)}
    </>
  );

  return (
    <dialog
      ref={dialog}
      className={`buy-panel ${styles.dialog}`}
      aria-labelledby="buy-panel-title"
      // Escape, and the back button on Android: one step back, like the browser's own.
      onCancel={(e) => { e.preventDefault(); back(); }}
      // A browser may close a dialog without asking twice; then the history has to follow.
      onClose={() => { if (window.history.state?.buyStep) close(); }}
      onClickCapture={(e) => {
        const href = (e.target as HTMLElement).closest('a:not([target])')?.getAttribute('href');
        // The basket link in the checkout, and this article's own name in the basket, mean the previous step here.
        if ((step === 'checkout' && href?.endsWith(`/${marketSlug('winkelmand')}`)) || (step === 'cart' && href?.endsWith(`/${marketSlug('product')}/${slug}`))) { e.preventDefault(); e.stopPropagation(); back(); }
      }}
    >
      <div className={styles.photo} aria-hidden="true">{picture}</div>

      <div className={styles.side} data-scroll>
        <header className={styles.head}>
          <button type="button" className={styles.back} onClick={back}><span aria-hidden="true">←</span> {t('pr.back')}</button>
          <button type="button" className={styles.close} onClick={close} aria-label={t('pr.close')}>✕</button>
        </header>

        <div className={styles.body}>
          <h2 id="buy-panel-title" className={styles.title}>{TITLE[step]}</h2>

          <div hidden={step !== 'choose'}>
            <div className={styles.model}>
              <span className={styles.thumb}>{picture}</span>
              <span className={styles.modelName}>{title}</span>
              <b className={styles.modelPrice}>{formatPrice(price)}</b>
            </div>

            <KeyChooser
              services={services}
              battery={battery}
              loose={loose}
              pouch={pouch}
              secondPrice={second ? Math.round((price - secondSaved) * 100) / 100 : null}
              secondSaved={secondSaved}
              noun={secondNoun(category)}
              choice={choice}
              onChange={setChoice}
              techNote={`${t('buy.techIn')} ${CORE_PROVINCES}. ${t('buy.techElsewhere')}`}
            />

            {(needs.kenteken || needs.oldKey) && (
              <p className={styles.notice}>
                {needs.cut ? `${t('pr.notice.cut')} ${t('pr.code.rule')} ${t('pr.notice.proof')}` : t('buy.notice.vehicle')}
                {needs.oldKey && ` ${t('pr.notice.send')}`}
              </p>
            )}
            <WhatWeNeed service={service} />
          </div>

          {step !== 'choose' && (failed ? (
            <p role="alert">{t('pr.cart.failed')} <Link href={`/${marketSlug('winkelmand')}`}>{t('pr.cart.open')}</Link></p>
          ) : !products ? (
            <p role="status">{t('pr.cart.loading')}</p>
          ) : step === 'cart' ? (
            <CartView products={products} onCheckout={() => go('checkout')} onContinue={close} />
          ) : (
            <CheckoutForm products={products} paymentStrip={paymentStrip} coupon={coupon} />
          ))}
        </div>

        {step === 'choose' && (
          <div className={styles.bar}>
            <div className={styles.sum} aria-live="polite">
              <span>{t('cart.subtotal')}</span>
              <span><b>{formatPrice(total)}</b>{MARKET.id !== 'de' && <small> {t('buy.inclVat')}</small>}</span>
              {choice.second && <span className={styles.saved}>{t('pr.saved')} {formatPrice(secondSaved)}</span>}
              <PriceNote className={styles.priceNote} />
            </div>
            <button type="button" className={styles.add} onClick={() => put(bundle)}>{t('shop.addToCart')}</button>
          </div>
        )}
      </div>
    </dialog>
  );
}
