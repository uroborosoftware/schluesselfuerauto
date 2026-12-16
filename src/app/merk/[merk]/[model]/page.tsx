import { alternatesFor } from '@/config/alternates';
import { slug, MARKET } from '@/config/market';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/webshop/ProductCard';
import HeroSearch from '@/components/webshop/HeroSearch';
import { facetLabel } from '@/lib/catalog';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import { getShopProducts } from '@/lib/shopCatalog';
import { modelPage } from '@/lib/models';
import { isConsumerProduct } from '@/lib/focus';
import { withBase } from '@/lib/base';
import { SITE_CONFIG } from '@/config/site.config';
import ContentBlocks from '@/components/webshop/ContentBlocks';
import { MODEL_TEXTS } from '@/content/modelTexts';
import { MODEL_TEXTS_DE } from '@/content/de/modelTexts';
import advies from '../../../advies/Advies.module.css';
import s from './ModelPage.module.css';

export const revalidate = 3600;

// The German page is its own text, not a translation: no plate search and no technician in Germany.
const DE = MARKET.id === 'de';
const TEXTS = DE ? MODEL_TEXTS_DE : MODEL_TEXTS;

type Props = { params: Promise<{ merk: string; model: string }> };

/* "kopen" wording on purpose: the main site's /merken pages are about having a
   key made by a technician; these are about buying the part. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { merk, model } = await params;
  const page = modelPage((await getShopProducts()).filter(isConsumerProduct), merk, model);
  if (!page) return {};
  const from = Math.min(...page.products.map((p) => p.price!).filter(Boolean));
  const name = `${page.make} ${page.model}`;
  const text = TEXTS[`${page.makeSlug}/${page.modelSlug}`];
  return {
    title: text?.title ?? (DE ? `Autoschlüssel für ${name} kaufen` : `Sleutel voor ${name} kopen`),
    description: text?.description ?? (DE
      ? `${page.products.length} Autoschlüssel, Gehäuse und Funkschlüssel für ${name}, ab ${formatPrice(from)}. Versandkostenfrei ab ${formatPrice(FREE_SHIPPING_FROM)}.`
      : `${page.products.length} autosleutels, behuizingen en afstandsbedieningen voor de ${name}, vanaf ${formatPrice(from)}. Zoek op kenteken, gratis verzending vanaf ${formatPrice(FREE_SHIPPING_FROM)}.`),
    alternates: {
      canonical: `${SITE_CONFIG.domain}/${slug('merk')}/${page.makeSlug}/${page.modelSlug}`,
      languages: alternatesFor(['merk', page.makeSlug, page.modelSlug]),
    },
  };
}

export default async function ModelPage({ params }: Props) {
  const { merk, model } = await params;
  const all = (await getShopProducts()).filter(isConsumerProduct);
  const page = modelPage(all, merk, model);
  if (!page) notFound();
  const text = TEXTS[`${page.makeSlug}/${page.modelSlug}`];
  const alsoFits = (text?.alsoFits ?? []).flatMap((slug) => all.find((p) => p.urlSlug === slug) ?? [])
    .filter((p) => !page.products.includes(p));

  const name = `${page.make} ${page.model}`;
  const prices = page.products.map((p) => p.price!).filter(Boolean);
  const from = Math.min(...prices);
  const groups = new Map<string, typeof page.products>();
  for (const p of page.products) {
    const k = p.category ?? 'overig';
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const uniq = (xs: (string | null | undefined)[]) => [...new Set(xs.filter(Boolean) as string[])];
  const freqs = uniq(page.products.map((p) => p.frequency)).slice(0, 4);
  const chips = uniq(page.products.map((p) => p.chip)).slice(0, 5);
  const blades = uniq(page.products.map((p) => p.blade)).slice(0, 5);

  // Per type: how many, and the price range — the facts an answer is made of.
  const types = ordered.map(([cat, list]) => {
    const ps = list.map((p) => p.price!).filter(Boolean);
    // German nouns keep their capital mid-sentence.
    return { label: DE ? facetLabel('category', cat) : facetLabel('category', cat).toLowerCase(), n: list.length, min: Math.min(...ps), max: Math.max(...ps) };
  });
  const typeText = types.map((x) => `${x.label} (${x.n}, ${x.min === x.max ? formatPrice(x.min) : `${formatPrice(x.min)}–${formatPrice(x.max)}`})`).join(', ');
  const batteries = uniq(page.products.map((p) => p.battery?.toUpperCase())).slice(0, 3);
  const needsLearning = ordered.some(([cat]) => ['afstandsbedieningen', 'smart-keys', 'transpondersleutels', 'printplaten'].includes(cat));
  const answer = DE
    ? `Für ${name} haben wir ${page.products.length} Artikel: ${typeText}. Alle Preise inkl. MwSt., zzgl. Versand, Lieferung in 3–5 Werktagen.`
    : `Voor de ${name} hebben wij ${page.products.length} artikelen: ${typeText}. Alle prijzen inclusief btw, levering in 3–5 werkdagen.`;

  const generatedFaq = DE ? [
    { q: `Welche Schlüssel und Teile gibt es für ${name}?`, a: answer },
    ...(blades.length ? [{ q: `Welchen Schlüsselbart hat ${name}?`, a: `Die Schlüssel für ${name} in unserem Sortiment haben den Bart ${blades.join(', ')}. Welchen Ihr Fahrzeug hat, hängt von Baujahr und Ausführung ab; vergleichen Sie mit Ihrem jetzigen Schlüssel.` }] : []),
    ...(freqs.length ? [{ q: `Auf welcher Frequenz funkt der Schlüssel für ${name}?`, a: `${freqs.join(' oder ')}, je nach Baujahr und Ausführung. Wählen Sie einen Schlüssel mit derselben Frequenz wie Ihr jetziger.` }] : []),
    ...(chips.length ? [{ q: `Welcher Transponder steckt im Schlüssel für ${name}?`, a: `${chips.join(', ')}. Der Transponder muss an die Wegfahrsperre des Fahrzeugs angelernt werden, bevor das Fahrzeug startet.` }] : []),
    ...(batteries.length ? [{ q: `Welche Batterie steckt im Schlüssel für ${name}?`, a: `Meist eine ${batteries.join(' oder ')}. Der Typ steht auf der alten Batterie.` }] : []),
    ...(needsLearning ? [{ q: `Muss ein neuer Schlüssel für ${name} angelernt werden?`, a: 'Ein neuer Funkschlüssel, Smart Key oder Transponderschlüssel ja: Er wird gefräst und mit einem Diagnosegerät am Fahrzeug angelernt. Tauschen Sie nur das Gehäuse und übernehmen Ihre eigene Elektronik, ist kein Anlernen nötig.' }] : []),
    { q: `Welcher Schlüssel passt zu meinem ${name}?`, a: 'Achten Sie auf die Anzahl der Tasten, die Form (Klappschlüssel oder feststehender Schlüssel) und den Schlüsselbart. Unsicher? Senden Sie uns ein Foto Ihres Schlüssels per WhatsApp, dann suchen wir den passenden Artikel heraus.' },
    { q: `Was kostet ein Schlüssel für ${name}?`, a: `Wir haben ${page.products.length} Artikel für ${name}, ab ${formatPrice(from)} inkl. MwSt. – vom einzelnen Gehäuse bis zum kompletten Funkschlüssel.` },
    { q: 'Können Sie den Schlüssel auch fräsen und die Elektronik übertragen?', a: `Ja. Fräsen nach Ihrem Schlüsselcode kostet ${formatPrice(SERVICE_SURCHARGE.cut_only)}, das Übertragen der Elektronik aus Ihrem alten Schlüssel ${formatPrice(SERVICE_SURCHARGE.send_in)}. Den Code finden Sie auf der Schlüsselkarte oder beim Vertragshändler; aus dem Kennzeichen können wir ihn nicht ableiten.` },
    { q: 'Wie schnell ist er da?', a: `In 3–5 Werktagen bei Ihnen, mit Sendungsverfolgung. Versandkostenfrei ab ${formatPrice(FREE_SHIPPING_FROM)}, 14 Tage Widerrufsrecht.` },
  ] : [
    { q: `Welke sleutels en onderdelen zijn er voor de ${name}?`, a: answer },
    ...(blades.length ? [{ q: `Welke sleutelbaard heeft de ${name}?`, a: `De sleutels voor de ${name} in ons assortiment hebben baard ${blades.join(', ')}. Welke uw auto heeft, hangt af van bouwjaar en uitvoering; vergelijk met uw huidige sleutel of zoek op kenteken.` }] : []),
    ...(freqs.length ? [{ q: `Op welke frequentie werkt de afstandsbediening van de ${name}?`, a: `${freqs.join(' of ')}, afhankelijk van bouwjaar en uitvoering. Neem een sleutel met dezelfde frequentie als uw huidige.` }] : []),
    ...(chips.length ? [{ q: `Welke transponder zit in de sleutel van de ${name}?`, a: `${chips.join(', ')}. De transponder moet aan de startonderbreker van de auto worden geleerd voordat de auto start.` }] : []),
    ...(batteries.length ? [{ q: `Welke batterij zit in de sleutel van de ${name}?`, a: `Meestal een ${batteries.join(' of ')}. Het type staat op de oude batterij.` }] : []),
    ...(needsLearning ? [{ q: `Moet een nieuwe sleutel voor de ${name} worden ingeleerd?`, a: `Een nieuwe afstandsbediening, smart key of transpondersleutel wel: die wordt gefreesd en met diagnoseapparatuur aan de auto geleerd. Vervangt u alleen de behuizing en zet u uw eigen elektronica over, dan is inleren niet nodig.` }] : []),
    { q: `Welke sleutel past op mijn ${name}?`, a: `Let op het aantal knoppen, de vorm (klapsleutel of vaste sleutel) en de sleutelbaard. Vul hierboven uw kenteken in, dan tonen wij alleen wat past. Twijfelt u? Stuur een foto van uw sleutel via WhatsApp, dan zoeken wij het voor u op.` },
    { q: `Wat kost een sleutel voor de ${name}?`, a: `Wij hebben ${page.products.length} artikelen voor de ${name}, vanaf ${formatPrice(from)} inclusief btw — van een losse behuizing tot een complete afstandsbediening.` },
    { q: 'Kunnen jullie de sleutel ook frezen en de elektronica overzetten?', a: `Ja. Frezen op uw sleutelcode kost ${formatPrice(SERVICE_SURCHARGE.cut_only)}, de elektronica uit uw oude sleutel overzetten ${formatPrice(SERVICE_SURCHARGE.send_in)}. Liever alles in één keer bij u aan huis? Onze monteur komt voor ${formatPrice(SERVICE_SURCHARGE.mobile_tech)}.` },
    { q: 'Hoe snel heb ik hem?', a: `Binnen 3–5 werkdagen in huis, met track & trace. Gratis verzending vanaf ${formatPrice(FREE_SHIPPING_FROM)} en 14 dagen bedenktijd.` },
  ];
  const ownFaq = text?.faq ?? [];
  const faq = [...ownFaq, ...generatedFaq.filter((g) => !ownFaq.some((f) => f.q === g.q))];

  const base = SITE_CONFIG.domain;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: DE ? 'Shop' : 'Webshop', item: base },
        { '@type': 'ListItem', position: 2, name: page.make, item: `${base}/${slug('merk')}/${page.makeSlug}` },
        { '@type': 'ListItem', position: 3, name: page.model, item: `${base}/${slug('merk')}/${page.makeSlug}/${page.modelSlug}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: DE ? `Schlüssel für ${name}` : `Sleutels voor ${name}`,
      itemListElement: page.products.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/${slug('product')}/${p.urlSlug}`, name: p.titleNl })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <div className={s.page}>
      {jsonLd.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />)}

      <section className={s.hero}>
        <div className={s.wrap}>
          <nav className={s.crumbs} aria-label={DE ? 'Brotkrümelnavigation' : 'Kruimelpad'}>
            <Link href="/">{DE ? 'Shop' : 'Webshop'}</Link> › <Link href={`/${slug('merk')}/${page.makeSlug}`}>{page.make}</Link> › <span>{page.model}</span>
          </nav>
          <div className={s.heroGrid}>
            <div>
              <h1>{text?.h1 ?? (DE ? `Schlüssel & Gehäuse für ${name}` : `Sleutels & behuizingen voor de ${name}`)}</h1>
              <p className={s.lead}>
                {DE
                  ? <>{page.products.length} Artikel für {name}, ab <b>{formatPrice(from)}</b>: {typeText}. Vergleichen Sie mit Ihrem jetzigen Schlüssel oder wählen Sie unten.</>
                  : <>{page.products.length} artikelen die passen op de {name}, vanaf <b>{formatPrice(from)}</b>: {typeText}. Zoek op kenteken om zeker te zijn, of kies hieronder.</>}
              </p>
              {(freqs.length > 0 || chips.length > 0 || blades.length > 0) && (
                <ul className={s.facts}>
                  {freqs.length > 0 && <li><span>{DE ? 'Frequenz' : 'Frequentie'}</span>{freqs.join(' · ')}</li>}
                  {chips.length > 0 && <li><span>Transponder</span>{chips.join(' · ')}</li>}
                  {blades.length > 0 && <li><span>{DE ? 'Schlüsselbart' : 'Sleutelbaard'}</span>{blades.join(' · ')}</li>}
                </ul>
              )}
            </div>
            <HeroSearch />
          </div>
        </div>
      </section>

      <div className={s.wrap}>
        <nav className={s.jump} aria-label={DE ? 'Arten' : 'Soorten'}>
          {text && <a href="#uitleg">{DE ? 'Welchen brauchen Sie?' : 'Welke heeft u nodig?'}</a>}
          {ordered.map(([cat, list]) => (
            <a key={cat} href={`#${cat}`}>{facetLabel('category', cat)} <span>{list.length}</span></a>
          ))}
        </nav>

        {ordered.map(([cat, list]) => (
          <section key={cat} id={cat} className={s.group}>
            <h2>{facetLabel('category', cat)} {DE ? 'für' : 'voor de'} {name}</h2>
            <div className={s.grid}>
              {list.map((p) => (
                <ProductCard
                  key={p.id}
                  slug={p.slug}
                  urlSlug={p.urlSlug}
                  title={p.titleNl}
                  category={facetLabel('category', cat)}
                  categorySlug={p.category} stock={p.stockQuantity}
                  price={formatPrice(p.price)}
                  amount={p.price}
                  img={p.image ?? withBase('/images/product-placeholder.svg')}
                  inStock={p.inStock}
                />
              ))}
            </div>
          </section>
        ))}

        {alsoFits.length > 0 && (
          <section className={s.group}>
            <h2>{DE ? 'Passt auch für' : 'Ook voor de'} {name}</h2>
            <div className={s.grid}>
              {alsoFits.map((p) => (
                <ProductCard
                  key={p.id}
                  slug={p.slug}
                  urlSlug={p.urlSlug}
                  title={p.titleNl}
                  category={facetLabel('category', p.category ?? 'overig')}
                  categorySlug={p.category}
                  price={formatPrice(p.price)}
                  amount={p.price}
                  img={p.image ?? withBase('/images/product-placeholder.svg')}
                  inStock={p.inStock}
                />
              ))}
            </div>
          </section>
        )}

        {text && (
          <article id="uitleg" className={`${advies.body} ${s.text}`}>
            <p>{text.intro}</p>
            {text.sections.map((sec) => (
              <section key={sec.h2}>
                <h2>{sec.h2}</h2>
                <ContentBlocks blocks={sec.blocks} />
              </section>
            ))}
          </article>
        )}

        <section className={s.faq}>
          <h2>{DE ? `Häufige Fragen zu Schlüsseln für ${name}` : `Veelgestelde vragen over sleutels voor de ${name}`}</h2>
          {faq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <p className={s.back}><Link href={`/${slug('merk')}/${page.makeSlug}`}>← {DE ? 'Alle Schlüssel für' : 'Alle sleutels voor'} {page.make}</Link></p>
      </div>
    </div>
  );
}
