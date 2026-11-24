import { MARKET, slug } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG, WHATSAPP_URL, isBtwConfigured } from '@/config/site.config';
import styles from './page.module.css';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? 'Kontakt' : 'Contact',
  description: de
    ? `Fragen zu einem Autoschlüssel oder Ihrer Bestellung? Rufen Sie an, schreiben Sie per WhatsApp oder E-Mail an ${MARKET.brandName}.`
    : 'Vragen over een autosleutel, uw bestelling of het inleren? Bel, WhatsApp of mail Autosleutel24.',
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('contact')}` },
};

export default function ContactPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{de ? 'Kontakt' : 'Contact'}</h1>
      <p className={styles.lead}>
        {de
          ? 'Sind Sie unsicher, ob ein Schlüssel zu Ihrem Auto passt, oder haben Sie eine Frage zu Ihrer Bestellung? Schicken Sie uns ein Foto Ihres aktuellen Schlüssels per WhatsApp – dann suchen wir den passenden Artikel für Sie heraus.'
          : 'Twijfelt u of een sleutel op uw auto past, of heeft u een vraag over uw bestelling? Stuur ons een foto van uw huidige sleutel via WhatsApp — dan zoeken wij het juiste artikel voor u.'}
      </p>

      <div className={styles.channels}>
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={styles.channel}>
          <strong>WhatsApp</strong>
          <span>{de ? 'Am schnellsten, auch mit Foto' : 'Het snelst, ook met een foto'}</span>
        </a>
        <a href={`tel:${SITE_CONFIG.phoneTel}`} className={styles.channel}>
          <strong>{SITE_CONFIG.phone}</strong>
          <span>{de ? 'Anrufen' : 'Bellen'}</span>
        </a>
        <a href={`mailto:${SITE_CONFIG.email}`} className={styles.channel}>
          <strong>{SITE_CONFIG.email}</strong>
          <span>{de ? 'E-Mail, auch für Rücksendungen' : 'E-mail, ook voor retouren'}</span>
        </a>
      </div>

      <dl className={styles.facts}>
        <dt>{de ? 'Unternehmen' : 'Bedrijf'}</dt>
        <dd>{SITE_CONFIG.fullName}, {SITE_CONFIG.address.street}, {SITE_CONFIG.address.postal} {SITE_CONFIG.address.city}</dd>
        <dt>{de ? 'Handelsregister (KvK)' : 'KvK'}</dt>
        <dd>{SITE_CONFIG.kvk}</dd>
        {isBtwConfigured() && (<><dt>{de ? 'USt-IdNr.' : 'Btw'}</dt><dd>{SITE_CONFIG.btw}</dd></>)}
      </dl>

      <p className={styles.more}>
        {de ? 'Rücksendung oder Beschwerde? Siehe ' : 'Retourneren of een klacht? Zie '}<Link href={`/${slug('verzending-en-retour')}`}>{de ? 'Versand, Rückgabe und Gewährleistung' : 'verzending, retour en garantie'}</Link>.
      </p>
    </div>
  );
}
