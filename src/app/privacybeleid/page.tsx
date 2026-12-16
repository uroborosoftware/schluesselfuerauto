import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site.config';
import { MARKET_ID, slug } from '@/config/market';
import { datenschutzDe, LEGAL_UPDATED_DE } from '@/content/de/legal';
import { chatEnabled } from '@/lib/chat/guards';

// The chat section follows a switch on the Worker (CHAT_AGENT_ENABLED), which a page built ahead cannot see.
export const dynamic = 'force-dynamic';

export const metadata: Metadata =
  MARKET_ID === 'de'
    ? {
        title: 'Datenschutzerklärung',
        description: `Wie ${SITE_CONFIG.fullName} personenbezogene Daten verarbeitet: Verantwortlicher, Rechtsgrundlagen, Auftragsverarbeiter, Speicherdauer und Ihre Rechte nach der DSGVO.`,
        alternates: { canonical: `${SITE_CONFIG.domain}/${slug('privacybeleid')}` },
      }
    : {
        title: 'Privacybeleid',
        description: `Privacybeleid van ${SITE_CONFIG.fullName}. GDPR/AVG conform.`,
        alternates: { canonical: `${SITE_CONFIG.domain}/privacybeleid` },
      };

export default function PrivacyPage() {
  return MARKET_ID === 'de' ? <DatenschutzPage /> : <NlPrivacyPage />;
}

/** Datenschutzerklärung, German build. Text lives in src/content/de/legal.ts. */
function DatenschutzPage() {
  return (
    <main>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 2rem' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <h1 style={{ color: '#fff' }}>Datenschutzerklärung</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>{LEGAL_UPDATED_DE}</p>
        </div>
      </section>

      <div className="container" style={{ padding: '3rem 2rem', maxWidth: 900 }}>
        {datenschutzDe(chatEnabled(process.env)).map((sec) => (
          <div key={sec.h} style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>{sec.h}</h2>
            {sec.p.map((text, i) => (
              <p key={i} style={{ lineHeight: 1.7, fontSize: '0.95rem', whiteSpace: 'pre-line', marginBottom: '0.75rem' }}>
                {text}
              </p>
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}

function NlPrivacyPage() {
  return (
    <main>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 2rem' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <h1 style={{ color: '#fff' }}>Privacybeleid</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>Laatste update: december 2026</p>
        </div>
      </section>

      <div className="container" style={{ padding: '3rem 2rem', maxWidth: 900 }}>
        {[
          { title: '1. Verantwoordelijke', content: `${SITE_CONFIG.fullName} (${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}) is verantwoordelijk voor de verwerking van persoonsgegevens zoals beschreven in dit privacybeleid. KVK: ${SITE_CONFIG.kvk} | E-mail: ${SITE_CONFIG.email}` },
          { title: '2. Welke Gegevens Verzamelen Wij?', content: 'Wij verzamelen: naam, telefoonnummer, e-mailadres, kenteken/voertuigdata (voor dienstverlening), factuurgegevens. Wij verzamelen géén bijzondere persoonsgegevens.' },
          { title: '3. Waarom Verwerken Wij Uw Gegevens?', content: 'Uitvoering van de overeenkomst (dienstverlening), facturatie, wettelijke verplichtingen, en op uw verzoek voor garantieclaims.' },
          { title: '4. Hoe Lang Bewaren Wij Uw Gegevens?', content: 'Factuurgegevens: 7 jaar (wettelijke bewaarplicht). Overige klantgegevens: maximaal 2 jaar na laatste contact.' },
          { title: '4a. Met Wie Delen Wij Uw Gegevens?', content: 'Alleen met partijen die nodig zijn om uw bestelling uit te voeren, elk onder een verwerkersovereenkomst: Mollie (betalingen), de vervoerder die uw pakket bezorgt (naam en adres), Resend (verzending van onze e-mails), Supabase (opslag van bestellingen en klantgegevens) en Vercel (hosting van de website). Sommige van deze partijen kunnen gegevens buiten de EU verwerken; dat gebeurt dan op basis van het EU-VS-gegevensprivacykader of standaardcontractbepalingen van de Europese Commissie. Heeft u marketingcookies toegestaan, dan vraagt Google u na uw betaling of het u na levering een korte enquête over uw bestelling mag mailen (Google Klantenreviews). Google ontvangt daarvoor uw e-mailadres, bestelnummer, land en de verwachte leverdatum. Wij verkopen uw gegevens nooit.' },
          { title: '5. Uw Rechten (AVG/GDPR)', content: 'U heeft het recht op inzage, correctie, verwijdering, bezwaar en dataportabiliteit. Neem contact op via ' + SITE_CONFIG.email + '. Bij een verzoek tot verwijdering maken wij uw gegevens in onze bestellingen en aanvragen anoniem; alleen de factuurgegevens bewaren wij nog tot de wettelijke termijn van 7 jaar voorbij is.' },
          { title: '6. Cookies', content: 'Deze website gebruikt noodzakelijke cookies (nodig om de site te laten werken) en, uitsluitend met uw toestemming, cookies voor statistieken (Google Analytics 4, Microsoft Clarity — inclusief opnames van websessies) en marketing (Google Ads, DoubleClick). Zonder uw toestemming worden deze niet geplaatst. U kunt uw keuze op elk moment wijzigen of intrekken via "Cookie-instellingen" onderaan elke pagina. Een volledig overzicht per cookie staat in ons cookiebeleid op /cookiebeleid.' },
          { title: '7. Contact & Klachten', content: `Vragen? Mail naar ${SITE_CONFIG.email}. U kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl).` },
        ].map((section) => (
          <div key={section.title} style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>{section.title}</h2>
            <p style={{ lineHeight: 1.7, fontSize: '0.95rem' }}>{section.content}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
