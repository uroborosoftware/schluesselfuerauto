import { MARKET, slug as marketSlug } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ADVIES } from '@/content/advies';
import { SHOP_FAQ } from '@/content/shopFaq';
import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import s from '../advies/Advies.module.css';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? 'Häufige Fragen zu Autoschlüsseln' : 'Veelgestelde vragen over autosleutels',
  description: de
    ? 'Antworten auf alle Fragen zu Autoschlüsseln, Gehäusen, Anlernen, Fräsen, Batterien, Versand und Rückgabe. Kurz und klar.'
    : 'Antwoorden op alle vragen over autosleutels, behuizingen, inleren, frezen, batterijen, verzending en retour. Kort en duidelijk.',
  alternates: { canonical: `${SITE_CONFIG.domain}/${marketSlug('veelgestelde-vragen')}` },
};

/*
 * Every question we answer anywhere, on one page: the shop's own and the
 * ones from each advice article. One FAQPage for all of it, so a search
 * engine or an assistant finds the answer here without reading twelve pages.
 */
export default function FaqPage() {
  const groups = [
    ...SHOP_FAQ,
    { group: de ? 'Rund um Autoschlüssel' : 'Over autosleutels', items: ADVIES.flatMap((a) => a.faq.map((f) => ({ ...f, href: `/${marketSlug('advies')}/${a.slug}` }))) },
  ];
  const all = groups.flatMap((g) => g.items);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: all.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <div className={s.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.narrow}`}>
          <nav className={s.crumbs} aria-label={de ? 'Brotkrumennavigation' : 'Kruimelpad'}><Link href="/">{de ? 'Shop' : 'Webshop'}</Link> › <span>{de ? 'Häufige Fragen' : 'Veelgestelde vragen'}</span></nav>
          <h1>{de ? 'Häufige Fragen' : 'Veelgestelde vragen'}</h1>
          <p className={s.lead}>{de ? `${all.length} Fragen zu Autoschlüsseln, Bestellung, Fräsen, Anlernen, Versand und Rückgabe, kurz beantwortet.` : `${all.length} vragen over autosleutels, bestellen, frezen, inleren, verzending en retour, kort beantwoord.`}</p>
        </div>
      </section>
      <div className={`${s.wrap} ${s.narrow}`}>
        {groups.map((g) => (
          <section key={g.group} className={s.faq} style={{ marginTop: '1.25rem' }}>
            <h2>{g.group}</h2>
            {g.items.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>
                  {f.a}
                  {'href' in f && f.href ? <> <Link href={f.href as string}>{de ? 'Mehr lesen →' : 'Lees meer →'}</Link></> : null}
                </p>
              </details>
            ))}
          </section>
        ))}
        <div className={s.help}>
          <p><b>{de ? 'Ihre Frage ist nicht dabei?' : 'Staat uw vraag er niet bij?'}</b>{de ? 'Schreiben Sie uns oder schicken Sie ein Foto Ihres Schlüssels.' : 'Stuur ons een bericht of een foto van uw sleutel.'}</p>
          <a className={s.wa} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{de ? 'Per WhatsApp fragen' : 'Vraag het via WhatsApp'}</a>
        </div>
      </div>
    </div>
  );
}
