'use client';

import React, { useId, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { slug } from '@/config/market';
import { t } from '@/i18n';
import { withBase } from '@/lib/base';
import { COUPON_AMOUNT_TEXT, COUPON_CONSENT_TEXT, COUPON_TERMS, couponEmailSnapshot, saveCouponEmail, subscribeCoupon } from '@/lib/coupon';
import { track } from '@/lib/track';
import styles from './CouponSignup.module.css';

/** Where the offer would be in the way: paying, an order's own pages, unsubscribing. A product page has its own copy. */
const NOT_ON = new RegExp(`^/(${['afrekenen', 'bedankt', 'bestelling', 'afmelden', 'toestemming', 'review', 'herroepen', 'product'].map(slug).join('|')})(/|$)`);

/**
 * "€5 korting" for an e-mail address. A block in the page, never a pop-up over it.
 * The code comes after a confirmation mail. The address stays in this browser, so
 * the checkout can fill it in. What the visitor agrees to, and that the code is
 * given in return for it, stands below the button.
 */
export default function CouponSignup({ band = false }: { band?: boolean }) {
  const id = useId();
  const path = usePathname();
  const sentTo = useSyncExternalStore(subscribeCoupon, couponEmailSnapshot, () => null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (band && NOT_ON.test(path)) return null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') ?? '').trim();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(withBase('/api/korting'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company: fd.get('company') }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? t('coupon.failed')); return; }
      saveCouponEmail(email);
      track('coupon_signup', { placement: band ? 'band' : 'product' });
    } catch {
      setError(t('co.err.network'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={band ? styles.band : styles.box} aria-labelledby={`${id}-t`}>
      <div className={styles.inner}>
        <div className={styles.text}>
          <h2 id={`${id}-t`} className={styles.title}>{COUPON_AMOUNT_TEXT} {t('coupon.title')}</h2>
          <p className={styles.terms}>{COUPON_TERMS}</p>
        </div>

        {sentTo ? (
          <div className={styles.done} role="status">
            <span>{t('coupon.sent.title')}</span>
            <p>{t('coupon.sent.pre')} {sentTo}. {t('coupon.sent.post')}</p>
            <button type="button" className={styles.again} onClick={() => saveCouponEmail('')}>{t('coupon.otherEmail')}</button>
          </div>
        ) : (
          <form onSubmit={submit} className={styles.form}>
            <div className={styles.row}>
              <label htmlFor={`${id}-e`} className={styles.label}>{t('coupon.email')}</label>
              <input id={`${id}-e`} name="email" type="email" required autoComplete="email" placeholder={t('coupon.email.ph')} className={styles.field} />
              <button type="submit" disabled={busy} className={styles.button}>{busy ? t('co.busy') : `${t('coupon.yesPre')} ${COUPON_AMOUNT_TEXT} ${t('coupon.yesPost')}`}</button>
            </div>
            {/* Honeypot: hidden from people, tempting to bots. */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className={styles.honeypot} />
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <p className={styles.consent}>{COUPON_CONSENT_TEXT} {t('mkt.more')} <Link href={`/${slug('privacybeleid')}`}>{t('co.terms.pp')}</Link></p>
          </form>
        )}
      </div>
    </section>
  );
}
