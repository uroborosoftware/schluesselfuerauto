import { slug, MARKET } from '@/config/market';
import { t } from '@/i18n';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site.config';
import { SHIPPING_COST, FREE_SHIPPING_FROM, SHIPPING_COST_BE, FREE_SHIPPING_FROM_BE, formatPrice } from '@/lib/catalog';
import { SHIP_COUNTRIES } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import VideoShelf from '@/components/webshop/ExplainerVideo';

/**
 * Shipping, returns and warranty.
 *
 * A Dutch webshop must state these before the order is placed — BW 6:230m
 * lists them among the information a consumer has to be given, and if the
 * right of withdrawal is not explained the fourteen days become twelve months
 * (BW 6:230o lid 2). The shop had none of it: no delivery times, no returns
 * address, no withdrawal form, and the checkout was already asking for money.
 *
 * The German market has the same duty under §§ 312d, 355 ff. BGB, which is
 * why the wording is translated rather than dropped. Two things are facts
 * rather than words there: the parcel goes back to the Netherlands, because
 * there is no German establishment, and the statutory Gewährleistung runs two
 * years alongside our own twelve-month Garantie. Both are said plainly in
 * src/i18n/de.ts; the Widerrufsbelehrung page carries the statutory text.
 *
 * The numbers come from the same constants the basket and the checkout charge,
 * so this page cannot drift away from what a customer actually pays.
 */

export const metadata: Metadata = {
  title: { absolute: `${t('ship.title')} | ${MARKET.brandName}` },
  description: t('ship.meta.desc'),
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('verzending-en-retour')}` },
};

/** Whether this market sells a technician visit at all. */
const TECHNICIAN = !MARKET.unavailableServices.includes('mobile_tech');

const h2: React.CSSProperties = {
  fontSize: '1.35rem',
  fontWeight: 800,
  color: '#0f172a',
  margin: '2.5rem 0 0.75rem',
};

const p: React.CSSProperties = { color: '#334155', lineHeight: 1.7, margin: '0 0 1rem' };

export default function ShippingReturnsPage() {
  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>
          {t('ship.title')}
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.75)', maxWidth: 620, margin: '1rem auto 0', lineHeight: 1.6 }}>
          {t('ship.lead')}
        </p>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        <VideoShelf first="levertijd" style={{ margin: '0 0 1rem' }} />
        <h2 style={{ ...h2, marginTop: 0 }}>{t('ship.costs.h2')}</h2>
        <ul style={{ ...p, paddingLeft: '1.2rem' }}>
          <li>
            {t('ship.cost.pre')} <strong>{formatPrice(SHIPPING_COST)}</strong> {t('ship.cost.post')}
          </li>
          <li>
            {t('home.freeShipHome')} <strong>{formatPrice(FREE_SHIPPING_FROM)}</strong>.
          </li>
          <li>
            {t('ship.time')} <strong>{t('ship.timeVal')}</strong>. {t('ship.timeNote')}
          </li>
          {SHIP_COUNTRIES.includes('BE') ? (
            <li>
              Verzending naar België: <strong>{formatPrice(SHIPPING_COST_BE)}</strong> per bestelling, gratis vanaf{' '}
              <strong>{formatPrice(FREE_SHIPPING_FROM_BE)}</strong>. Onze monteur komt alleen in Nederland.
            </li>
          ) : (
            <li>{t('ship.area')}</li>
          )}
          <li>
            {t('ship.track')}{' '}
            <Link href={`/${slug('bestelling-volgen')}`} style={{ color: 'var(--shop-accent)', fontWeight: 700 }}>{t('link.track')}</Link>.
          </li>
        </ul>

        {/*
          * The technician is a van from Bussum. Where the market cannot send
          * one (MARKET.unavailableServices) the section is not translated but
          * removed — posting the key in and out travels fine and stays.
          */}
        {TECHNICIAN ? (
          <>
            <h2 style={h2}>{t('ship.tech.h2')}</h2>
            <p style={p}>
              {t('ship.tech.1')} <strong>{formatPrice(SERVICE_SURCHARGE.mobile_tech)}</strong> {t('ship.tech.2')}
            </p>
          </>
        ) : (
          <h2 style={h2}>{t('ship.sendin.h2')}</h2>
        )}
        <p style={p}>
          {t('ship.sendin.1')} <strong>{formatPrice(SERVICE_SURCHARGE.send_in)}</strong>.{' '}
          {t('ship.repair.1')}{' '}
          <Link href={`/${slug('reparatie')}`} style={{ color: 'var(--shop-accent)', fontWeight: 700 }}>{t('ship.repair.link')}</Link>{' '}
          ({formatPrice(SERVICE_SURCHARGE.repair)}, {t('ship.repair.incl')}). {t('ship.postage')}
        </p>
        <p style={p}>{t('ship.cutNote')}</p>

        <h2 id="retour" style={{ ...h2, scrollMarginTop: 100 }}>{t('ship.ret.h2')}</h2>
        <p style={p}>
          {t('ship.ret.1')} <strong>{t('ship.ret.days')}</strong> {t('ship.ret.2')}{' '}
          <strong>{t('ship.ret.unused')}</strong> {t('ship.ret.3')}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '.75rem', margin: '0 0 1.25rem' }}>
          <div style={{ border: '1px solid #bbf7d0', background: '#f0fdf4', borderRadius: 10, padding: '1rem 1.1rem' }}>
            <strong style={{ color: '#166534' }}>✓ {t('ship.ok.title')}</strong>
            <ul style={{ ...p, margin: '.5rem 0 0', paddingLeft: '1.1rem' }}>
              <li>{t('ship.ok.1')}</li>
              <li>{t('ship.ok.2')}</li>
              <li>{t('ship.ok.3')}</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #fecaca', background: '#fef2f2', borderRadius: 10, padding: '1rem 1.1rem' }}>
            <strong style={{ color: '#991b1b' }}>✗ {t('ship.no.title')}</strong>
            <ul style={{ ...p, margin: '.5rem 0 0', paddingLeft: '1.1rem' }}>
              <li>{t('ship.no.1')}</li>
              <li>{t('ship.no.2')}</li>
              <li>{t('ship.no.3')}</li>
              <li>{t('ship.no.4')}</li>
            </ul>
          </div>
        </div>
        <ul style={{ ...p, paddingLeft: '1.2rem' }}>
          <li><strong>{t('ship.b.used')}</strong> {t('ship.b.used.t')}</li>
          <li><strong>{t('ship.b.custom')}</strong> {t('ship.b.custom.t')}</li>
          <li><strong>{t('ship.b.damaged')}</strong> {t('ship.b.damaged.t')}</li>
          <li><strong>{t('ship.b.business')}</strong> {t('ship.b.business.t')}</li>
        </ul>
        <h3 style={{ ...h2, fontSize: '1.1rem', margin: '1.5rem 0 .5rem' }}>{t('ship.how.h3')}</h3>
        <ol style={{ ...p, paddingLeft: '1.2rem' }}>
          <li>
            {t('ship.how.btn')}{' '}
            <Link href={`/${slug('herroepen')}`} style={{ color: 'var(--shop-accent)', fontWeight: 700 }}>{t('withdraw.title')}</Link>, {t('ship.how.via')}{' '}
            <a href={`mailto:${SITE_CONFIG.email}`} style={{ color: 'var(--shop-accent)' }}>{SITE_CONFIG.email}</a>{' '}
            {t('shop.listOr')} {SITE_CONFIG.phone}, {t('ship.how.1b')}
          </li>
          <li>
            {t('ship.how.2')}{' '}
            {SITE_CONFIG.address.street
              ? `${SITE_CONFIG.fullName}, ${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city} (${SITE_CONFIG.address.country})`
              : t('ship.how.2addr')}{' '}
            {t('ship.how.2b')}
          </li>
          <li>{t('ship.how.3')}</li>
        </ol>
        <p style={p}>
          {t('ship.form.pre')}{' '}
          <a
            href={t('ship.form.url')}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--shop-accent)' }}
          >
            {t('ship.form.link')}
          </a>{' '}
          {t('ship.form.post')}
        </p>

        <h2 style={h2}>{t('ship.warranty.h2')}</h2>
        <p style={p}>
          {t('ship.warranty.1')} <strong>{t('prod.warranty')}</strong>. {t('ship.warranty.2')}
        </p>
        <p style={p}>{t('ship.warranty.excl')}</p>

        {/* Harmonised EU notice (Art. 22a RL 2011/83/EU, DVO (EU) 2025/1960): official file, unedited, in colour. */}
        {MARKET.id === 'de' && (
          <section id="gewaehrleistung" style={{ scrollMarginTop: 100 }}>
            <h2 style={h2}>Gesetzliche Gewährleistung</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/legal/gesetzliche-gewaehrleistung.png"
              width={1654}
              height={2339}
              loading="lazy"
              style={{ width: '100%', maxWidth: 620, height: 'auto', display: 'block', margin: '0.5rem 0 1.5rem', border: '1px solid #d9dee5' }}
              alt="Gesetzliche Gewährleistung: Mindestens zwei Jahre gesetzliche Gewährleistung der Vertragsmäßigkeit für Waren, die in der Europäischen Union verkauft werden. Verkäufer haften für jede Vertragswidrigkeit, die zum Zeitpunkt der Lieferung bestand und innerhalb dieses Zeitraums erkennbar wird, und müssen kostenlose Nachbesserung oder Ersatzlieferung, in bestimmten Fällen eine Preisminderung oder die vollständige Erstattung des Kaufpreises anbieten. Melden Sie dem Verkäufer das Problem so bald wie möglich und legen Sie einen Kaufnachweis vor. Weitere Informationen: europa.eu/youreurope/garantien"
            />
          </section>
        )}

        <h2 style={h2}>{t('ship.after.h2')}</h2>
        <p style={p}>{t('ship.after.1')}</p>

        <h2 style={h2}>{t('ship.complaint.h2')}</h2>
        <p style={p}>
          {t('ship.complaint.1')} {SITE_CONFIG.phone} {t('ship.complaint.2')}{' '}
          <a href={`mailto:${SITE_CONFIG.email}`} style={{ color: 'var(--shop-accent)' }}>{SITE_CONFIG.email}</a>.{' '}
          {t('ship.complaint.3')}
        </p>

        <p style={{ ...p, marginTop: '2.5rem', fontSize: '.9rem', color: '#64748b' }}>
          {t('ship.seeAlso')}{' '}
          <Link href={`/${slug('algemene-voorwaarden')}`} style={{ color: 'var(--shop-accent)' }}>{t('co.terms.tc')}</Link>{' '}
          {t('title.and')}{' '}
          <Link href={`/${slug('privacybeleid')}`} style={{ color: 'var(--shop-accent)' }}>{t('co.terms.pp')}</Link>.
        </p>
      </div>
    </main>
  );
}
