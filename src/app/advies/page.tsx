import { t } from '@/i18n';
import { MARKET, slug } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ADVIES } from '@/content/advies';
import { SITE_CONFIG } from '@/config/site.config';
import s from './Advies.module.css';

const de = MARKET.id === 'de';

export const metadata: Metadata = {
  title: de ? 'Ratgeber zu Autoschlüsseln' : 'Advies over autosleutels',
  description: de
    ? `Welchen Autoschlüssel haben Sie, was macht der Transponder und wie tauschen Sie Gehäuse oder Batterie selbst? Verständlich erklärt von ${MARKET.brandName}.`
    : 'Welke autosleutel heeft u, wat doet de transponder en hoe vervangt u zelf een behuizing of batterij? Heldere uitleg van Autosleutel24.',
  alternates: { canonical: `${SITE_CONFIG.domain}/${slug('advies')}` },
};

export default function AdviesIndex() {
  const base = SITE_CONFIG.domain;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: de ? 'Ratgeber zu Autoschlüsseln' : 'Advies over autosleutels',
    itemListElement: ADVIES.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/${slug('advies')}/${a.slug}`, name: a.title })),
  };
  return (
    <div className={s.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className={s.hero}>
        <div className={s.wrap}>
          <nav className={s.crumbs} aria-label={de ? 'Brotkrumennavigation' : 'Kruimelpad'}><Link href="/">{de ? 'Shop' : 'Webshop'}</Link> › <span>{de ? 'Ratgeber' : 'Advies'}</span></nav>
          <h1>{de ? 'Ratgeber zu Autoschlüsseln' : 'Advies over autosleutels'}</h1>
          <p className={s.lead}>{de ? 'Bevor Sie bestellen: So erkennen Sie, welchen Schlüssel Sie haben, was der Chip macht und was Sie selbst tauschen können.' : 'Voordat u bestelt: zo weet u welke sleutel u heeft, wat de chip doet en wat u zelf kunt vervangen.'}</p>
        </div>
      </section>
      <div className={s.wrap}>
        <div className={s.cards}>
          {ADVIES.map((a) => (
            <Link key={a.slug} href={`/${slug('advies')}/${a.slug}`} className={s.card}>
              <h2>{a.title}</h2>
              <p>{a.description}</p>
              <span className={s.more}>{t('advice.readMore')}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
