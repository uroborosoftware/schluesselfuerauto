import { MARKET, slug } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/webshop/InfoPage';
import { SITE_CONFIG } from '@/config/site.config';
import { CORE_PROVINCES } from '@/lib/serviceArea';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? 'Über uns' : 'Over ons',
  description: de
    ? `${MARKET.brandName}: Ersatzteile für Autoschlüssel – Gehäuse, Fernbedienungen, Smart Keys, Platinen und Batterien – per Post aus den Niederlanden.`
    : 'Autosleutel24: monteurs die dagelijks autosleutels maken en inleren, en een webshop voor wie het onderdeel zelf wil bestellen.',
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('over-ons')}` },
};

export default function AboutPage() {
  const a = SITE_CONFIG.address;
  if (de) {
    return (
      <InfoPage crumb="Über uns" title={`Über ${MARKET.brandName}`} lead="Wir verkaufen Ersatzteile für Autoschlüssel und versenden sie per Post. Sie bestellen das Teil, das Ihnen fehlt, und kümmern sich selbst um den Einbau.">
        <h2>Wer wir sind</h2>
        <p>{MARKET.brandName} ist der Onlineshop von {SITE_CONFIG.fullName} aus den Niederlanden. Bei uns finden Sie Gehäuse, Funkfernbedienungen, Smart Keys, Platinen und Batterien für Autoschlüssel vieler Marken. Wir haben kein Ladengeschäft und keine Werkstatt: Alle Bestellungen werden per Post verschickt.</p>
        <h2>Warum bei uns bestellen?</h2>
        <ul>
          <li>Den passenden Schlüssel finden: Vergleichen Sie Ihren Schlüssel mit unseren Fotos und Angaben, oder schicken Sie uns ein Foto per WhatsApp – wir suchen den passenden Artikel für Sie heraus.</li>
          <li>Gehäuse tauschen, Elektronik umsetzen oder einen neuen Schlüssel kaufen: Sie entscheiden selbst, was Sie brauchen. Das Fräsen und Anlernen übernimmt ein Schlüsseldienst oder Ihre Werkstatt vor Ort.</li>
          <li>Klare Preise inklusive MwSt., Lieferung in 3–5 Werktagen, 14 Tage Widerrufsrecht.</li>
        </ul>
        <h2>Unternehmensangaben</h2>
        <ul>
          <li>Der Shop wird betrieben von {SITE_CONFIG.fullName}</li>
          <li>Handelsregisternummer (KvK): {SITE_CONFIG.kvk}</li>
          <li>{a.street}, {a.postal} {a.city}</li>
          <li>{SITE_CONFIG.email} · {SITE_CONFIG.phone}</li>
        </ul>
        <p>Lesen Sie auch unseren <Link href={`/${slug('advies')}`}>Ratgeber zu Autoschlüsseln</Link>.</p>
      </InfoPage>
    );
  }
  return (
    <InfoPage crumb="Over ons" title="Over Autosleutel24" lead="Wij maken en programmeren autosleutels, elke dag, bij klanten voor de deur. Deze webshop is er voor wie alleen het onderdeel nodig heeft.">
      <h2>Wie zijn wij?</h2>
      <p>Autosleutel24 begon als mobiele sleutelservice: onze monteurs komen met een servicewagen naar de klant, frezen de sleutel ter plekke en leren hem aan de auto. In de webshop vindt u dezelfde onderdelen die wij zelf gebruiken: behuizingen, afstandsbedieningen, smart keys, printplaten en batterijen.</p>
      <h2>Waarom bij ons bestellen?</h2>
      <ul>
        <li>Wij weten welke sleutel past: zoek op kenteken, of stuur een foto en wij zoeken het voor u op.</li>
        <li>Frezen, elektronica overzetten of een monteur aan huis: u kiest zelf hoeveel u uit handen geeft.</li>
        <li>Monteur aan huis in {CORE_PROVINCES}; elders in Nederland op afspraak.</li>
        <li>Duidelijke prijzen inclusief btw, levering in 3–5 werkdagen, 14 dagen bedenktijd.</li>
      </ul>
      <h2>Bedrijfsgegevens</h2>
      <ul>
        <li>De webshop wordt geëxploiteerd door {SITE_CONFIG.fullName}</li>
        <li>KvK {SITE_CONFIG.kvk}</li>
        <li>{a.street}, {a.postal} {a.city}</li>
        <li>{SITE_CONFIG.email} · {SITE_CONFIG.phone}</li>
      </ul>
      <p>Op zoek naar een monteur die vandaag komt? Bekijk onze <a href="https://www.autosleutel24.nl">sleutelservice aan huis</a>. Of lees eerst ons <Link href={`/${slug('advies')}`}>advies over autosleutels</Link>.</p>
    </InfoPage>
  );
}
