'use client';

import { useActionState, useEffect } from 'react';
import { track } from '@/lib/track';
import { requestQuote, type QuoteState } from '@/app/offerte/actions';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import styles from './QuoteRequest.module.css';
import { MARKET } from '@/config/market';

const de = MARKET.id === 'de';

const NEEDS = de
  ? ['Autoschlüssel mit Fernbedienung', 'Schlüsselgehäuse', 'Smart Key / Keyless', 'Ersatzschlüssel ohne Tasten', 'Weiß ich nicht – bitte beraten Sie mich']
  : ['Autosleutel met afstandsbediening', 'Sleutelbehuizing', 'Smart key / keyless', 'Reservesleutel zonder knoppen', 'Weet ik niet — adviseer mij'];

/** For the car or part the webshop doesn't list: the office answers with a price. */
export default function QuoteRequest({ make = '', model = '', title = de ? 'Nicht gefunden? Wir suchen ihn für Sie.' : 'Niet gevonden? Wij zoeken het voor u.' }: { make?: string; model?: string; title?: string }) {
  const [state, action, pending] = useActionState<QuoteState, FormData>(requestQuote, { ok: false });
  const wa = `${WHATSAPP_URL}?text=${encodeURIComponent(de ? `Hallo, ich suche einen Schlüssel für mein ${[make, model].filter(Boolean).join(' ') || 'Auto'}.` : `Hallo, ik zoek een sleutel voor mijn ${[make, model].filter(Boolean).join(' ') || 'auto'}.`)}`;

  // Same event name the service site counts as a key event.
  useEffect(() => { if (state.ok) track('generate_lead', { lead_source: 'webshop_quote', make: make || undefined }); }, [state.ok, make]);

  if (state.ok) {
    return (
      <div className={styles.box} role="status">
        <h2 className={styles.title}>{de ? 'Anfrage erhalten' : 'Aanvraag ontvangen'}</h2>
        <p>{de ? 'Wir suchen den passenden Schlüssel heraus und senden Ihnen innerhalb eines Werktags einen Preis. Eilig? Rufen Sie an:' : 'Wij zoeken de juiste sleutel op en sturen u binnen één werkdag een prijs. Haast? Bel'} {SITE_CONFIG.phone}.</p>
      </div>
    );
  }

  return (
    <form action={action} className={styles.box}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.lead}>{de ? 'Nicht alles steht online. Geben Sie Ihr Auto an, dann erhalten Sie innerhalb eines Werktags einen Preis – unverbindlich.' : 'Niet alles staat online. Laat uw auto achter, dan krijgt u binnen één werkdag een prijs — vrijblijvend.'}</p>
      <div className={styles.grid}>
        <label>{de ? 'Marke' : 'Merk'}<input name="make" defaultValue={make} autoComplete="off" /></label>
        <label>Model<input name="model" defaultValue={model} autoComplete="off" /></label>
        <label>{de ? 'Baujahr' : 'Bouwjaar'}<input name="year" inputMode="numeric" maxLength={4} placeholder="2015" /></label>
        {!de && <label>Kenteken<input name="kenteken" autoCapitalize="characters" placeholder="AB-123-C" /></label>}
      </div>
      <label>{de ? 'Was suchen Sie?' : 'Wat zoekt u?'}
        <select name="need" defaultValue={NEEDS[0]}>{NEEDS.map((n) => <option key={n}>{n}</option>)}</select>
      </label>
      <label>{de ? 'Anmerkung (optional)' : 'Toelichting (optioneel)'}<textarea name="note" rows={3} placeholder={de ? 'z. B. Anzahl der Tasten, Schlüssel verloren oder defekt' : 'Bijv. aantal knoppen, sleutel kwijt of kapot'} /></label>
      <div className={styles.grid}>
        <label>{de ? 'Name' : 'Naam'} *<input name="name" required autoComplete="name" /></label>
        <label>{de ? 'Telefon' : 'Telefoon'}<input name="phone" type="tel" autoComplete="tel" /></label>
        <label className={styles.wide}>{de ? 'E-Mail' : 'E-mail'}<input name="email" type="email" autoComplete="email" /></label>
      </div>
      <input name="company" tabIndex={-1} autoComplete="off" className={styles.hp} aria-hidden="true" />
      {state.error && <p className={styles.error} role="alert">{state.error}</p>}
      <button className={styles.send} disabled={pending}>{pending ? (de ? 'Wird gesendet…' : 'Versturen…') : (de ? 'Preis anfragen' : 'Vraag een prijs aan')}</button>
      <a className={styles.wa} href={wa} target="_blank" rel="noopener noreferrer">{de ? 'Oder per WhatsApp senden' : 'Of stuur het via WhatsApp'}</a>
    </form>
  );
}
