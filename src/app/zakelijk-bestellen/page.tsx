import { MARKET, slug, categoryPath } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { infoStyles as s } from '@/components/webshop/InfoPage';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? 'Geschäftskunden: Bestellung für Werkstätten und Schlüsseldienste' : 'Zakelijk bestellen voor garages en sleutelmakers',
  description: de
    ? `Werkstatt, Schlüsseldienst oder Autohaus? Bestellen Sie geschäftlich bei ${MARKET.brandName}: feste Ansprechperson, Preis auf Anfrage bei größeren Mengen, Rechnung auf Ihren Firmennamen und Artikel außerhalb unseres Sortiments.`
    : 'Garage, sleutelmaker of autobedrijf? Bestel zakelijk bij Autosleutel24: vaste contactpersoon, prijs op aanvraag bij volume, factuur op bedrijfsnaam en artikelen buiten ons assortiment.',
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('zakelijk-bestellen')}` },
};

/*
 * Only what the office actually offers (agreed 22-10-2026): a quote for
 * volume, articles outside the shop, one contact person, and an invoice in
 * the company's name. No fixed discount percentage and no pay-later.
 */
export default function BusinessPage() {
  if (de) {
    return (
      <InfoPage crumb="Geschäftskunden" title="Geschäftskunden" lead="Für Werkstätten, Schlüsseldienste, Autohäuser und Leasinggesellschaften, die regelmäßig Schlüssel, Gehäuse oder Ersatzteile benötigen.">
        <h2>Was Sie als Geschäftskunde erhalten</h2>
        <ul>
          <li><strong>Feste Ansprechperson:</strong> ein Kontakt per WhatsApp, Telefon oder E-Mail.</li>
          <li><strong>Preis auf Anfrage:</strong> Sie bestellen größere Mengen oder regelmäßig? Fordern Sie ein Angebot an; wir erstellen Ihnen einen individuellen Preis.</li>
          <li><strong>Artikel außerhalb unseres Sortiments:</strong> Ein Schlüssel, eine Platine oder ein Werkzeug fehlt im Shop? Wir fragen bei unseren Lieferanten nach.</li>
          <li><strong>Rechnung auf den Firmennamen:</strong> mit Ihrem Firmennamen, Ihrer USt-IdNr. und auf Wunsch Ihrer eigenen Referenz, für Ihre Buchhaltung.</li>
        </ul>
        <h2>So funktioniert es</h2>
        <ol className={s.steps}>
          <li><b>Firmendaten senden</b>Firmenname, USt-IdNr., Ansprechperson und ungefähre Bestellmenge an {SITE_CONFIG.email}.</li>
          <li><b>Wir melden uns</b>Ihre feste Ansprechperson ruft Sie an oder schreibt Ihnen so schnell wie möglich.</li>
          <li><b>Bestellen</b>Über den Shop: Wählen Sie an der Kasse „Ich bestelle als Unternehmen“ und geben Sie Ihren Firmennamen und, falls vorhanden, Ihre USt-IdNr. und eine eigene Referenz an. Oder senden Sie Ihre Liste per E-Mail oder WhatsApp und erhalten Sie ein Angebot.</li>
        </ol>
        <p className={s.tip}><strong>Fachhandel: </strong>Programmiergeräte, Fräsen, Schlüsselmaschinen und Werkstattbedarf finden Sie unter <Link href={`/${slug('categorie')}/accessoires`}>Fachhandel</Link>.</p>
        <p>
          <a className={s.wa} href={`mailto:${SITE_CONFIG.email}?subject=Gesch%C3%A4ftskonto%20anfragen`}>Geschäftskonto anfragen</a>{' '}
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">oder per WhatsApp</a>
        </p>
      </InfoPage>
    );
  }
  return (
    <InfoPage crumb="Zakelijk bestellen" title="Zakelijk bestellen" lead="Voor garages, sleutelmakers, autobedrijven en leasemaatschappijen die regelmatig sleutels, behuizingen of onderdelen nodig hebben.">
      <h2>Wat u krijgt als zakelijke klant</h2>
      <ul>
        <li><strong>Vaste contactpersoon:</strong> één aanspreekpunt via WhatsApp, telefoon of e-mail.</li>
        <li><strong>Prijs op aanvraag:</strong> bestelt u grotere aantallen of regelmatig? Vraag een offerte; wij maken een prijs op maat.</li>
        <li><strong>Artikelen buiten ons assortiment:</strong> staat een sleutel, printplaat of gereedschap niet in de webshop? Wij vragen het na bij onze leveranciers.</li>
        <li><strong>Factuur op bedrijfsnaam:</strong> met uw bedrijfsnaam, KvK-nummer en desgewenst uw eigen referentie, voor uw administratie.</li>
      </ul>
      <h2>Zo werkt het</h2>
      <ol className={s.steps}>
        <li><b>Stuur uw bedrijfsgegevens</b>Bedrijfsnaam, KvK-nummer, contactpersoon en wat u ongeveer bestelt, naar {SITE_CONFIG.email}.</li>
        <li><b>Wij nemen contact op</b>Uw vaste contactpersoon belt of mailt u zo snel mogelijk.</li>
        <li><b>Bestellen</b>Via de webshop: vink bij het afrekenen “Ik bestel als bedrijf” aan en vul uw bedrijfsnaam en KvK-nummer in. Of stuur uw lijst per e-mail of WhatsApp en ontvang een offerte.</li>
      </ol>
      <p className={s.tip}><strong>Vakhandel: </strong>programmeerapparatuur, frezen, sleutelmachines en werkplaatsbenodigdheden vindt u onder <Link href={categoryPath('accessoires')}>Vakhandel</Link>.</p>
      <p>
        <a className={s.wa} href={`mailto:${SITE_CONFIG.email}?subject=Zakelijk%20account%20aanvragen`}>Zakelijk account aanvragen</a>{' '}
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">of via WhatsApp</a>
      </p>
    </InfoPage>
  );
}
