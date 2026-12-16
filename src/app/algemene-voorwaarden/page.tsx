import { slug, MARKET_ID } from '@/config/market';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG, isBtwConfigured } from '@/config/site.config';
import { SHIPPING_COST, FREE_SHIPPING_FROM, SHIPPING_COST_BE, FREE_SHIPPING_FROM_BE, VAT_RATE, formatPrice } from '@/lib/catalog';
import { AGB_DE, LEGAL_UPDATED_DE } from '@/content/de/legal';

/**
 * Algemene voorwaarden — and, on the German build, the AGB that next.config.ts
 * rewrites /agb onto. Different law, so the German text is its own (see
 * src/content/de/legal.ts) rather than a translation; the Dutch page below is
 * live and unchanged.
 *
 * The shop takes orders and, once a payment provider is connected, money — and
 * had no terms at all. BW 6:230m requires the trader's identity, the total
 * price, the delivery arrangements, the right of withdrawal and the complaints
 * procedure to be given before the order is placed, and Mollie will ask for
 * this page during onboarding as well.
 *
 * Deliberately short and readable. Everything here is either a legal default
 * or a number the code already applies; nothing is invented for effect.
 */

export const metadata: Metadata =
  MARKET_ID === 'de'
    ? {
        title: 'Allgemeine Geschäftsbedingungen',
        description:
          'Die Bedingungen, zu denen wir Autoschlüssel, Gehäuse und Zubehör nach Deutschland liefern: Preise, Versand, Zahlung, Widerruf und Gewährleistung.',
        alternates: { canonical: `${SITE_CONFIG.domain}/${slug('algemene-voorwaarden')}` },
      }
    : {
        title: 'Algemene voorwaarden',
        description:
          'De voorwaarden waaronder Autosleutel24 autosleutels, onderdelen en montage aan huis levert.',
        alternates: { canonical: `${SITE_CONFIG.domain}/algemene-voorwaarden` },
      };

const h2: React.CSSProperties = {
  fontSize: '1.2rem',
  fontWeight: 800,
  color: '#0f172a',
  margin: '2.25rem 0 0.6rem',
};

const p: React.CSSProperties = { color: '#334155', lineHeight: 1.7, margin: '0 0 1rem' };

export default function TermsPage() {
  return MARKET_ID === 'de' ? <AgbPage /> : <NlTermsPage />;
}

/** AGB, German build. Text lives in src/content/de/legal.ts. */
function AgbPage() {
  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>
          Allgemeine Geschäftsbedingungen
        </h1>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        {AGB_DE.map((sec, i) => (
          <div key={sec.h}>
            <h2 style={i === 0 ? { ...h2, marginTop: 0 } : h2}>{sec.h}</h2>
            {sec.p.map((text, j) => (
              <p key={j} style={{ ...p, whiteSpace: 'pre-line' }}>{text}</p>
            ))}
          </div>
        ))}

        <p style={{ ...p, marginTop: '0.5rem' }}>
          <Link href="/widerrufsbelehrung" style={{ color: 'var(--shop-accent)' }}>
            Zur vollständigen Widerrufsbelehrung
          </Link>
        </p>

        <p style={{ ...p, marginTop: '2.5rem', fontSize: '.9rem', color: '#64748b' }}>
          {LEGAL_UPDATED_DE}
        </p>
      </div>
    </main>
  );
}

function NlTermsPage() {
  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>
          Algemene voorwaarden
        </h1>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        <h2 style={{ ...h2, marginTop: 0 }}>1. Wie wij zijn</h2>
        <p style={p}>
          {SITE_CONFIG.fullName}, mobiele autosleutelservice en webshop, werkzaam in{' '}
          {SITE_CONFIG.serviceAreaString}.<br />
          E-mail: {SITE_CONFIG.email} · Telefoon: {SITE_CONFIG.phone}
          <br />
          {SITE_CONFIG.address.street && (
            <>
              Adres: {SITE_CONFIG.address.street}, {SITE_CONFIG.address.postal} {SITE_CONFIG.address.city}
              <br />
            </>
          )}
          KvK-nummer: {SITE_CONFIG.kvk}
          {isBtwConfigured() && (
            <>
              <br />
              Btw-identificatienummer: {SITE_CONFIG.btw}
            </>
          )}
        </p>

        <h2 style={h2}>2. Waarop deze voorwaarden gelden</h2>
        <p style={p}>
          Op elke bestelling in onze webshop en op elke opdracht aan onze monteur. Wijkt er iets
          af, dan leggen wij dat schriftelijk vast; dan gaat die afspraak voor.
        </p>

        <h2 style={h2}>3. Prijzen</h2>
        <p style={p}>
          Alle prijzen in de webshop zijn in euro&apos;s en inclusief {Math.round(VAT_RATE * 100)}%
          btw. Verzending binnen Nederland kost {formatPrice(SHIPPING_COST)} en is gratis vanaf{' '}
          {formatPrice(FREE_SHIPPING_FROM)}; naar België kost verzending {formatPrice(SHIPPING_COST_BE)} en is die
          gratis vanaf {formatPrice(FREE_SHIPPING_FROM_BE)}. Wat u op de laatste stap van het bestelproces ziet
          staan, is het totaalbedrag dat wordt afgeschreven — daar komt niets bij.
        </p>

        <h2 style={h2}>4. De overeenkomst</h2>
        <p style={p}>
          De koop komt tot stand zodra wij uw bestelling bevestigen. Wij mogen een bestelling
          weigeren of annuleren wanneer een artikel niet meer leverbaar is of wanneer een prijs
          door een kennelijke fout verkeerd op de site stond; u krijgt dan binnen 14 dagen uw
          geld terug.
        </p>

        <h2 style={h2}>5. Levering</h2>
        <p style={p}>
          Wij leveren binnen 3 tot 5 werkdagen, en in elk geval binnen 30 dagen. Lukt dat niet,
          dan mag u de koop kosteloos ontbinden. Het risico van beschadiging of verlies ligt bij
          ons tot het moment dat u — of iemand die u aanwijst — het pakket ontvangt.
        </p>

        <h2 style={h2}>6. Bedenktijd en retour</h2>
        <p style={p}>
          Als consument heeft u 14 dagen bedenktijd. Op maat gemaakte artikelen zijn daarvan
          uitgezonderd: een sleutel die wij op uw verzoek frezen op uw sleutelcode of inleren op uw
          auto, is op uw voertuig toegesneden (BW 6:230p onder c). Een sleutel die is ingeleerd
          (of waarmee dat is geprobeerd), gefreesd, geopend of waarin elektronica is overgezet, is
          niet meer te verkopen: retourneren mag, maar de waardevermindering is dan de volledige
          prijs en u krijgt niets terug (BW 6:230s lid 3). Bij een beschadigde of onvolledige
          retour trekken wij de waardevermindering af. Wij mogen met terugbetalen wachten tot wij
          het artikel hebben ontvangen (BW 6:230r lid 4). Voor zakelijke klanten is herroeping
          uitgesloten. De volledige regeling staat op{' '}
          <Link href={`/${slug('verzending-en-retour')}`} style={{ color: 'var(--shop-accent)' }}>verzending en retour</Link>.
        </p>

        <h2 style={h2}>7. Garantie en conformiteit</h2>
        <p style={p}>
          Wij geven 12 maanden garantie op elektronica. Daarnaast heeft u altijd recht op een
          product dat doet wat u ervan mag verwachten (BW 7:17); die wettelijke aanspraak
          vervalt niet door onze garantietermijn.
        </p>

        <h2 style={h2}>8. Werk aan uw voertuig</h2>
        <p style={p}>
          Onze monteur werkt alleen aan een voertuig wanneer u kunt aantonen dat u eigenaar bent
          of daartoe gemachtigd. Wij vragen daarom om uw kenteken en een legitimatie. Wij openen
          of programmeren geen voertuig zonder dat bewijs — ook niet met spoed.
        </p>
        <p style={p}>
          Voor het inleren van een sleutel wordt met de boordelektronica van uw auto gewerkt. Wij
          zijn niet aansprakelijk voor gebreken die daar al waren, of voor gevolgschade door een
          storing die losstaat van ons werk.
        </p>

        <h2 style={h2}>9. Aansprakelijkheid</h2>
        <p style={p}>
          Onze aansprakelijkheid is beperkt tot het bedrag van de betreffende opdracht of
          bestelling. Deze beperking geldt niet bij opzet of bewuste roekeloosheid en evenmin
          waar de wet dwingend anders bepaalt.
        </p>

        <h2 style={h2}>10. Klachten en geschillen</h2>
        <p style={p}>
          Meld een klacht binnen bekwame tijd bij {SITE_CONFIG.email}. Wij reageren binnen twee
          werkdagen. Op deze voorwaarden is Nederlands recht van toepassing. Komen wij er samen
          niet uit, dan kunt u terecht bij de bevoegde Nederlandse rechter.
        </p>

        <p style={{ ...p, marginTop: '2.5rem', fontSize: '.9rem', color: '#64748b' }}>
          Laatst bijgewerkt: oktober 2026.
        </p>
      </div>
    </main>
  );
}
