'use client';
import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import PriceNote from './PriceNote';
import { withBase } from '@/lib/base';

import React, { useState, useCallback, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import styles from './CheckoutForm.module.css';
import {
  pruneCart, clampCart,
  priceCart,
  SECOND_KEY_PERCENT,
  SERVICE_LABEL,
  SERVICE_NEEDS,
} from '@/lib/cart';
import { useCart } from '@/lib/useCart';
import type { CartProduct } from '@/lib/shopCatalog';
import { MARKETING_CONSENT_TEXT } from '@/lib/marketing/consent';
import { COUPON_AMOUNT, couponApplies, couponEmailSnapshot, couponFrom, isPersonalCode, subscribeCoupon } from '@/lib/coupon';
import { formatPrice, SHIP_COUNTRIES, type ShipCountry } from '@/lib/money';
import { inCoreArea, BY_APPOINTMENT_TEXT } from '@/lib/serviceArea';
import { rememberBuyer } from '@/lib/googleReviews';
import { track, tagSession } from '@/lib/track';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import { ASSURANCES } from '@/lib/assurances';
import DeliveryPromise from './DeliveryPromise';

/*
 * The postcode field follows the market: "1404 HT" in NL, five digits in DE.
 * The market's own pattern is reused rather than restated, wrapped in the
 * whitespace tolerance the Dutch field has always had so that nobody is
 * suddenly rejected for a trailing space.
 */
const POSTCODE_PATTERN = `\\s*(?:${MARKET.postcodePattern.source.replace(/^\^|\$$/g, '')})\\s*`;

/** "Musterstraße 5a" holds its own house number, "Straße des 17. Juni" does not. */
const HAS_NUMBER = /\d[\s/-]*[a-z]{0,3}\s*$/i;

/**
 * Checkout.
 *
 * Guest checkout only — in this category a customer buys about once a year, so
 * forcing an account before payment costs more orders than it saves.
 *
 * The totals shown here are recalculated on the server before the payment is
 * created; nothing the browser sends can change what is charged.
 */
export default function CheckoutForm({
  products,
  paymentStrip,
  coupon = false,
  marketing = false,
}: {
  products: CartProduct[];
  /** Rendered on the server — the icon list reads the filesystem. */
  paymentStrip?: React.ReactNode;
  /** couponReady() on the server. False: nothing about a discount code is on the page. */
  coupon?: boolean;
  /** consentReady() on the server. False: no box about marketing mail. */
  marketing?: boolean;
}) {
  const lines = useCart();

  // Lines for products that are gone would count in the badge but never show here.
  useEffect(() => pruneCart((id) => products.some((x) => x.slug === id && x.price != null)), [products]);
  // Someone who lands here straight from an old tab gets the same stock cap as the basket page.
  useEffect(() => clampCart((id) => products.find((x) => x.slug === id)?.stock), [products, lines]);

  const lookup = useCallback(
    (id: string) => {
      const p = products.find((x) => x.slug === id);
      return p ? { titleNl: p.titleNl, price: p.price, image: p.image, category: p.category } : undefined;
    },
    [products]
  );
  const [country, setCountry] = useState<ShipCountry>(SHIP_COUNTRIES[0]);
  /*
   * The discount code. It belongs to one e-mail address, so it is checked with
   * the address in the form, and changing that address takes it off again.
   * Someone who asked for the code in this browser finds the address filled in.
   */
  const savedEmail = useSyncExternalStore(subscribeCoupon, couponEmailSnapshot, () => null);
  const sentTo = coupon ? savedEmail : null;
  const [typedEmail, setEmail] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const email = typedEmail ?? sentTo ?? '';
  const [applied, setApplied] = useState<{ email: string; code: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const before = priceCart(lines, lookup, country);
  const enough = coupon && couponApplies(before.subtotalInc, applied?.code ?? code);
  const couponOn = enough && !!applied && (isPersonalCode(applied.code) || applied.email === email.trim().toLowerCase());
  const totals = couponOn ? priceCart(lines, lookup, country, COUPON_AMOUNT) : before;

  async function applyCode(mail: string, value: string) {
    if (!mail.trim() && !isPersonalCode(value)) { setCodeError(t('coupon.emailFirst')); return; }
    setChecking(true);
    setCodeError(null);
    try {
      const res = await fetch(withBase('/api/korting/controle'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail, code: value }) });
      if (res.ok) setApplied({ email: mail.trim().toLowerCase(), code: value });
      else setCodeError((await res.json()).error ?? t('coupon.checkFailed'));
    } catch {
      setCodeError(t('coupon.checkFailed'));
    } finally {
      setChecking(false);
    }
  }

  const needsTechnician = totals.lines.some((l) => l.service === 'mobile_tech');
  /*
   * Cutting a blade and programming a key both need the vehicle, and both are
   * refused without proof the car is the customer's. Read from the service
   * definition so a service added later cannot skip the question.
   */
  const needsKenteken = totals.lines.some((l) => SERVICE_NEEDS[l.service].kenteken);
  const needsOldKey = totals.lines.some((l) => SERVICE_NEEDS[l.service].oldKey);
  const needsCut = totals.lines.some((l) => SERVICE_NEEDS[l.service].cut);
  // What the order API will refuse. Said before the form is filled in, not after the order button.
  const soldOut = totals.lines.filter((l) => { const p = products.find((x) => x.slug === l.slug); return !!p && (p.inStock === false || p.stock === 0); });

  // Funnel: begin_checkout when the form is shown, add_shipping_info on submit, add_payment_info when Mollie opens.
  const funnelItems = () => totals.lines.map((l) => ({ item_id: l.slug, item_name: l.title, item_variant: l.service, quantity: l.quantity, price: Math.round((l.lineTotal / l.quantity) * 100) / 100 }));
  const shown = totals.lines.length > 0;
  useEffect(() => {
    if (shown) { track('begin_checkout', { value: totals.totalInc, items: funnelItems() }); tagSession('step', 'checkout'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A 409 is about the basket, not the form: the way out is on another page.
  const [basketError, setBasketError] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [business, setBusiness] = useState(false);
  const [postcode, setPostcode] = useState('');
  const [housenumber, setHousenumber] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  // 'auto' once the register answered, so the customer is told where the street came from and can still overrule it.
  const [addressFrom, setAddressFrom] = useState<'typed' | 'auto'>('typed');

  /*
   * Dutch shop only: postcode + huisnummer fills in the street and the town,
   * like every Dutch shop. /api/adres proxies the Kadaster's open register.
   * Debounced, and it only ever fills: both fields stay editable, and a failed or slow lookup
   * leaves the form as it was. withBase, or under /webshop the call 404s.
   */
  useEffect(() => {
    if (MARKET.id !== 'nl') return;
    const pc = postcode.replace(/\s+/g, '');
    if (!/^[1-9][0-9]{3}[a-zA-Z]{2}$/.test(pc) || !/^[0-9]/.test(housenumber.trim())) return;
    const timer = setTimeout(() => {
      fetch(withBase('/api/adres'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postcode: pc, housenumber: housenumber.trim() }) })
        .then((r) => r.json())
        .then((d) => { if (d?.found) { setStreet(d.street); setCity(d.city); setAddressFrom('auto'); } })
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [postcode, housenumber]);
  const noTechnicianHere = needsTechnician && country === 'BE';
  const byAppointment = needsTechnician && country === 'NL' && /^\s*[1-9][0-9]{3}/.test(postcode) && !inCoreArea(postcode);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // A code that is filled in but not taken off would be paid for by somebody who thinks he has it.
    if (code.trim() && !couponOn) {
      setError(enough
        ? t('coupon.notApplied')
        : `${t('coupon.minimumPre')} ${formatPrice(couponFrom(code))}. ${t('coupon.minimumPost')}`);
      return;
    }
    setBusy(true);
    setError(null);
    setBasketError(false);

    const fd = new FormData(e.currentTarget);
    track('add_shipping_info', { value: totals.totalInc, needs_technician: needsTechnician, items: funnelItems() });
    try {
      const res = await fetch(withBase('/api/checkout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines,
          company: honeypot,
          business: business ? { name: fd.get('companyName'), kvk: fd.get('companyKvk'), btw: fd.get('companyBtw'), reference: fd.get('companyReference') } : undefined,
          coupon: couponOn ? applied?.code : undefined,
          name: fd.get('name'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          street: `${fd.get('street') ?? ''} ${fd.get('housenumber') ?? ''}`.trim(),
          country,
          postcode: fd.get('postcode'),
          city: fd.get('city'),
          kenteken: fd.get('kenteken'),
          keyCode: fd.get('keyCode'),
          // true only when ticked; the server takes nothing else (src/lib/marketing/consent.ts).
          marketingConsent: fd.get('marketingConsent') === 'yes',
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        track('checkout_error', { reason: String(json.code ?? json.mollie ?? json.error ?? res.status).slice(0, 100), status: res.status });
        tagSession('checkout_error', res.status);
        // The payment provider's own wording is for us (it is in the checkout_error event above), not for the buyer.
        setError(json.error ?? t('co.err.generic'));
        setBasketError(res.status === 409);
        setBusy(false);
        return;
      }
      if (json.checkoutUrl) {
        // The basket is cleared on /bedankt once Mollie says paid, so a
        // cancelled payment comes back to a full basket.
        track('add_payment_info', { value: totals.totalInc, payment_type: 'mollie', items: funnelItems() });
        rememberBuyer(String(fd.get('email') ?? ''), country);
        window.location.assign(json.checkoutUrl);
        return;
      }
      track('checkout_error', { reason: 'no_checkout_url' });
      setError(t('co.err.noPayment'));
      setBusy(false);
    } catch {
      track('checkout_error', { reason: 'network' });
      setError(t('co.err.network'));
      setBusy(false);
    }
  }

  if (!totals.lines.length) {
    return (
      <p className={styles.empty}>
        {t('shop.cartEmpty')} <Link href={`/${slug('catalogus')}`}>{t('shop.toCatalogue')}</Link>
      </p>
    );
  }

  const pieces = totals.lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <form onSubmit={submit} className={styles.grid}>
      <div className={styles.card}>
        {/* On a phone the order summary sits below the whole form: say what is being paid before asking for an address. */}
        <p className={styles.recap}>
          <span>{pieces} {t(pieces === 1 ? 'co.article' : 'co.articles')} · {totals.shipping === 0 ? t('co.freeShipping') : `${formatPrice(totals.shipping)} ${t('co.plusShipping')}`}</span>
          <strong>{t('cart.total')} {formatPrice(totals.totalInc)}</strong>
        </p>

        {soldOut.length > 0 && (
          <div className={styles.warn} role="alert">
            <p>{t('co.soldOut')} {soldOut.map((l) => l.title).join(', ')}.</p>
            <Link href={`/${slug('winkelmand')}`}>{t('co.editCart')}</Link>
          </div>
        )}

        <h2 className={styles.h2}>{t('co.yourDetails')}</h2>

        <label><span className={styles.label}>{t('co.name')}</span><input name="name" required autoComplete="name" className={styles.field} /></label>
        <label><span className={styles.label}>{t('co.email')}</span><input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={styles.field} /></label>
        <label><span className={styles.label}>{t(needsTechnician ? 'co.phone.tech' : 'co.phone')}</span><input name="phone" type="tel" required={needsTechnician} autoComplete="tel" className={styles.field} /></label>

        <label className={styles.consent}>
          <input type="checkbox" checked={business} onChange={(e) => setBusiness(e.target.checked)} />
          <span>{t('co.business')}</span>
        </label>
        {business && (
          <>
            <label><span className={styles.label}>{t('co.business.name')}</span><input name="companyName" required maxLength={120} autoComplete="organization" className={styles.field} /></label>
            {country === 'DE' ? (
              <label><span className={styles.label}>{t('co.business.vat')}</span><input name="companyBtw" maxLength={20} autoComplete="off" autoCapitalize="characters" placeholder="DE123456789" className={styles.field} /></label>
            ) : (
              <div className={styles.pair}>
                <label><span className={styles.label}>{t(country === 'BE' ? 'co.business.kvkBE' : 'co.business.kvk')}</span><input name="companyKvk" required maxLength={20} autoComplete="off" inputMode="numeric" placeholder={country === 'BE' ? '0123.456.789' : '12345678'} className={styles.field} /></label>
                <label><span className={styles.label}>{t('co.business.vat')}</span><input name="companyBtw" maxLength={20} autoComplete="off" autoCapitalize="characters" placeholder={country === 'BE' ? 'BE0123456789' : 'NL123456789B01'} className={styles.field} /></label>
              </div>
            )}
            <label><span className={styles.label}>{t('co.business.ref')}</span><input name="companyReference" maxLength={60} autoComplete="off" className={styles.field} /></label>
          </>
        )}

        {SHIP_COUNTRIES.length > 1 && (
          <label><span className={styles.label}>{t('co.country')}</span>
            <select name="country" autoComplete="country" value={country} onChange={(e) => setCountry(e.target.value as ShipCountry)} className={styles.field}>
              {SHIP_COUNTRIES.map((c) => <option key={c} value={c}>{t(`co.country.${c}`)}</option>)}
            </select>
          </label>
        )}
        {noTechnicianHere && (
          <div className={styles.warn} role="alert">
            <p>{t('co.country.noTech')}</p>
            <Link href={`/${slug('winkelmand')}`}>{t('co.editCart')}</Link>
          </div>
        )}
        <div className={styles.pair}>
          <label><span className={styles.label}>{t('co.postcode')}</span><input name="postcode" required autoComplete="postal-code" placeholder={country === 'BE' ? '2000' : MARKET.postcodeExample} value={postcode} onChange={(e) => setPostcode(e.target.value)} pattern={country === 'BE' ? '\\s*[1-9][0-9]{3}\\s*' : POSTCODE_PATTERN} title={country === 'BE' ? t('co.postcode.titleBE') : `${t('co.postcode.title')} ${MARKET.postcodeExample}`} className={styles.field} /></label>
          {/* Browser autofill puts "Musterstraße 5" in the street and leaves this empty; then it must not block the order. */}
          <label><span className={styles.label}>{t('co.housenumber')}</span><input name="housenumber" required={!HAS_NUMBER.test(street)} autoComplete="off" inputMode="text" placeholder="12 A" value={housenumber} onChange={(e) => setHousenumber(e.target.value)} className={styles.field} /></label>
        </div>
        <label><span className={styles.label}>{t('co.street')}</span><input name="street" required autoComplete="address-line1" value={street} onChange={(e) => { setStreet(e.target.value); setAddressFrom('typed'); }} className={styles.field} /></label>
        <label><span className={styles.label}>{t('co.city')}</span><input name="city" required autoComplete="address-level2" value={city} onChange={(e) => { setCity(e.target.value); setAddressFrom('typed'); }} className={styles.field} /></label>
        {addressFrom === 'auto' && <p className={styles.small}>{t('co.address.auto')}</p>}

        {/*
          * The vehicle the work is for. In the Netherlands that is the
          * kenteken, which the RDW register resolves. A German Kennzeichen
          * resolves nothing here, so the German shop asks for the FIN from the
          * Zulassungsbescheinigung Teil I instead — the field name stays
          * `kenteken` because that is what the order API and the office's
          * order view call it.
          */}
        {needsKenteken && (
          <div className={styles.warn}>
            <p>{t(needsTechnician ? 'co.vehicle.tech' : needsCut ? 'co.cut.ask' : 'co.transfer.ask')}</p>
            <label><span className={styles.label}>{t('co.vehicle.label')}</span><input name="kenteken" required placeholder={t('co.vehicle.ph')} className={`${styles.field} ${styles.plate}`} /></label>
            {needsCut && (
              <label><span className={styles.label}>{t('co.keyCode')}</span><input name="keyCode" required autoComplete="off" maxLength={40} placeholder={t('co.keyCode.ph')} className={styles.field} /></label>
            )}
            <p className={styles.small}>{t('co.vehicle.proof')}</p>
          </div>
        )}

        {byAppointment && (
          <div className={styles.info}>
            <p><strong>{t('co.byAppointment')}</strong> {BY_APPOINTMENT_TEXT}</p>
          </div>
        )}

        {needsOldKey && (
          <div className={styles.info}>
            <p>
              <strong>{t('co.oldKey.title')}</strong> {t('co.oldKey.pre')}{' '}
              {totals.lines.some((l) => l.service.startsWith('repair')) && `${t('co.oldKey.repair')} `}
              {t('co.oldKey.transfer')}{needsCut && t('co.oldKey.cut')} {t('co.oldKey.post')}
            </p>
          </div>
        )}

        {/* Optional and unticked: consent to marketing mail has to be given freely (§ 7 UWG, Art. 7 DSGVO). Never pre-tick this. */}
        {marketing && (
          <label className={styles.consent}>
            <input type="checkbox" name="marketingConsent" value="yes" />
            <span>{MARKETING_CONSENT_TEXT} {t('mkt.more')} <Link href={`/${slug('privacybeleid')}`} target="_blank">{t('co.terms.pp')}</Link></span>
          </label>
        )}

        {/* Honeypot — hidden from people, tempting to bots. Not called "company": a browser fills that in by itself and the order would be dropped. */}
        <input
          type="text" name="website" value={honeypot} tabIndex={-1} autoComplete="off" aria-hidden="true"
          onChange={(e) => setHoneypot(e.target.value)}
          className={styles.honeypot}
        />

        <p className={styles.terms}>
          {t('co.terms.pre')}{' '}
          <Link href={`/${slug('algemene-voorwaarden')}`}>{t('co.terms.tc')}</Link> {t('co.terms.and')}{' '}
          <Link href={`/${slug('privacybeleid')}`}>{t('co.terms.pp')}</Link>. {t('co.terms.withdrawal')}{' '}
          (<Link href={MARKET.id === 'de' ? '/widerrufsbelehrung' : `/${slug('verzending-en-retour')}#retour`}>{t('co.terms.returns')}</Link>)
          {t('co.terms.unused')}
          {totals.lines.some((l) => l.service !== 'product_only') && ` ${t('co.terms.madeToOrder')}`}
        </p>
      </div>

      <aside className={`${styles.card} ${styles.summary}`}>
        <h2 className={styles.h2}>{t('co.yourOrder')}</h2>

        <ul className={styles.lines}>
          {totals.lines.map((l) => (
            <li key={`${l.slug}-${l.service}`}>
              <span>
                {l.quantity}× {l.title}
                <span className={styles.service}>{SERVICE_LABEL[l.service]}{l.discount > 0 && ` · ${SECOND_KEY_PERCENT}${t('cart.secondKey')}`}</span>
              </span>
              <span className={styles.amount}>{formatPrice(l.lineTotal)}</span>
            </li>
          ))}
        </ul>

        {coupon && (
          <div className={styles.coupon}>
            <label htmlFor="checkout-coupon" className={styles.label}>{t('coupon.label')}</label>
            {couponOn ? (
              <p className={styles.couponOn} role="status">
                <span><b>{applied?.code}</b> {t('coupon.applied')}</span>
                <button type="button" onClick={() => { setApplied(null); setCode(''); }}>{t('cart.remove')}</button>
              </p>
            ) : (
              <>
                <span className={styles.couponRow}>
                  {/* Enter in this field must check the code, not order and pay. */}
                  <input id="checkout-coupon" value={code} maxLength={40} autoComplete="off" autoCapitalize="characters" className={styles.field}
                    onChange={(e) => { setCode(e.target.value); setCodeError(null); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (code.trim() && enough) void applyCode(email, code); } }} />
                  <button type="button" disabled={checking || !enough || !code.trim()} onClick={() => void applyCode(email, code)}>{checking ? t('co.busy') : t('coupon.apply')}</button>
                </span>
                {!enough && (code.trim() || sentTo) && <p className={styles.couponNote}>{t('coupon.validFrom')} {formatPrice(couponFrom(code))}{t('coupon.toGoPre')} {formatPrice(couponFrom(code) - before.subtotalInc)}{t('coupon.toGoPost')}</p>}
                {enough && sentTo && !code && <p className={styles.couponNote}>{t('coupon.inMail')}</p>}
                {codeError && <p role="alert" className={styles.couponError}>{codeError}</p>}
              </>
            )}
          </div>
        )}

        <dl className={styles.totals}>
          <div><dt>{t('cart.subtotal')}</dt><dd>{formatPrice(totals.subtotalInc)}</dd></div>
          <div><dt>{t('cart.shipping')}</dt><dd>{totals.shipping === 0 ? t('cart.free') : formatPrice(totals.shipping)}</dd></div>
          {couponOn && <div className={styles.saved}><dt>{t('coupon.label')}</dt><dd>− {formatPrice(COUPON_AMOUNT)}</dd></div>}
          <div className={styles.grand}><dt>{t('cart.total')}</dt><dd>{formatPrice(totals.totalInc)}</dd></div>
          {(totals.discountInc > 0 || couponOn) && <div className={styles.saved}><dt>{t('cart.saved')}</dt><dd>{formatPrice(totals.discountInc + (couponOn ? COUPON_AMOUNT : 0))}</dd></div>}
          <div className={styles.vat}><dt>{t('cart.vatOf')} ({Math.round(MARKET.vatRate * 100)}%)</dt><dd>{formatPrice(totals.totalVat)}</dd></div>
        </dl>
        <PriceNote />

        {error && (
          <p role="alert" className={styles.error}>
            {error}
            {basketError && <> <Link href={`/${slug('winkelmand')}`}>{t('co.toCart')}</Link></>}
          </p>
        )}

        {/*
          * BW 6:230v lid 3 — and in Germany § 312j Abs. 3 BGB, which demands
          * the exact words "zahlungspflichtig bestellen" on the button.
          */}
        <button type="submit" disabled={busy || soldOut.length > 0 || noTechnicianHere} className={styles.submit}>
          {busy ? t('co.busy') : t('co.submit')}
        </button>

        {/* The same four promises as in the buy box, repeated where doubt peaks; the delivery one as a date. */}
        <ul className={styles.assurances}>
          {ASSURANCES.map(([label, path], i) => (
            <li key={label}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={path} /></svg>
              {/* The last one is the delivery time. */}
              {i === ASSURANCES.length - 1 && !needsTechnician ? <DeliveryPromise inStock={soldOut.length === 0} oldKey={needsOldKey} /> : label}
            </li>
          ))}
        </ul>

        <p className={styles.help}>
          {t('co.help')} <a href={`tel:${SITE_CONFIG.phoneTel}`}>{SITE_CONFIG.phone}</a> {t('shop.listOr')}{' '}
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t('ty.pendingWa')}</a>.
        </p>

        <div className={styles.payments}>{paymentStrip}</div>
      </aside>
    </form>
  );
}
