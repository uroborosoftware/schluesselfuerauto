'use client';

import { useState } from 'react';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import { WHATSAPP_URL } from '@/config/site.config';
import { SERVICE_NEEDS, SERVICE_LABEL, type ServiceOption } from '@/lib/services';
import styles from './WhatWeNeed.module.css';

/**
 * What the customer has to give us before a service can be carried out.
 *
 * SERVICE_NEEDS has always known this — {kenteken, oldKey} per service — but
 * nothing ever showed it to the customer. They picked "Frezen op sleutelcode"
 * (EUR 19,95), read one line telling them to "geef uw sleutelcode door", and
 * were given no field to put it in and no idea where to find it. The code then
 * arrives wrong, or not at all, and the blade is cut to it anyway.
 *
 * Shown before the buy button rather than at checkout. By checkout the customer
 * has already decided; a surprise request there is friction at the worst
 * possible moment, and a code typed under pressure is a code typed wrong.
 *
 * The warning is the point of this component, not decoration. The withdrawal
 * right falls away for goods made to the consumer's specification only if the
 * consumer was told BEFORE ordering. The returns page already claims "dat ziet
 * u ook vóór het bestellen" — this is what makes that sentence true.
 */
/*
 * Dropping by a partner is a Dutch answer: the partners are in Amsterdam,
 * Utrecht, Den Haag, Alkmaar and Apeldoorn. Offering it to a German buyer
 * offers a counter they cannot reach, so that tab exists in NL only — the
 * same gate HeroSearch puts on the plate search.
 */
const WALK_IN = MARKET.id === 'nl';

export default function WhatWeNeed({ service }: { service: ServiceOption }) {
  const needs = SERVICE_NEEDS[service];
  const [source, setSource] = useState<'card' | 'dealer' | 'langs' | null>(null);

  // "Alleen product" asks nothing of anybody; stay out of the way.
  if (!needs.kenteken && !needs.oldKey) return null;

  const cuts = service === 'cut_only' || service === 'cut_and_send' || service === 'mobile_tech';

  return (
    <section className={styles.box} aria-labelledby="wwn-title">
      <h3 id="wwn-title" className={styles.title}>{t('wwn.title')}</h3>
      <p className={styles.lead}>{t('wwn.leadPre')} <strong>{SERVICE_LABEL[service]}</strong> {t('wwn.leadPost')}</p>

      <ol className={styles.steps}>
        {cuts && (
          <li>
            <b>{t('wwn.code')}</b> {t('wwn.codeOr')}
            <div className={styles.where}>
              <span className={styles.whereLabel}>{t('wwn.where')}</span>
              <div className={styles.tabs} role="group" aria-label={t('wwn.where')}>
                <button type="button" className={source === 'card' ? styles.tabOn : styles.tab}
                        aria-pressed={source === 'card'} onClick={() => setSource('card')}>
                  {t('wwn.tab.card')}
                </button>
                <button type="button" className={source === 'dealer' ? styles.tabOn : styles.tab}
                        aria-pressed={source === 'dealer'} onClick={() => setSource('dealer')}>
                  {t('wwn.tab.dealer')}
                </button>
                {WALK_IN && (
                  <button type="button" className={source === 'langs' ? styles.tabOn : styles.tab}
                          aria-pressed={source === 'langs'} onClick={() => setSource('langs')}>
                    {t('wwn.tab.visit')}
                  </button>
                )}
              </div>
              {source === 'card' && (
                <p className={styles.answer}>{t('wwn.a.card')}</p>
              )}
              {WALK_IN && source === 'langs' && (
                <p className={styles.answer}>{t('wwn.a.visit')}</p>
              )}
              {source === 'dealer' && (
                <p className={styles.answer}>{t('wwn.a.dealer')}</p>
              )}
            </div>
          </li>
        )}
        {needs.oldKey && (
          <li>
            <b>{t('wwn.oldKey')}</b> {t('wwn.oldKey.text')}
          </li>
        )}
        {needs.kenteken && !cuts && <li><b>{t('wwn.vehicle')}</b> {t('wwn.vehicle.text')}</li>}
      </ol>

      {cuts && (
        <p className={styles.warn}>
          <b>{t('wwn.warn.label')}</b> {t('wwn.warn.we')} <b>{t('wwn.warn.exact')}</b>. {t('wwn.warn.madeToOrder')}{' '}
          {t('wwn.warn.noPhotoPre')} <b>{t('wwn.warn.noPhoto')}</b>: {t('wwn.warn.source')}
          <a href={WHATSAPP_URL} className={styles.wa}> {t('wwn.warn.wa')}</a> {t('wwn.warn.tail')}
        </p>
      )}
    </section>
  );
}
