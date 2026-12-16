import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ProductCard from '@/components/webshop/ProductCard';
import HeroSearch from '@/components/webshop/HeroSearch';
import { categoryPath, MARKET, slug } from '@/config/market';
import { facetLabel } from '@/lib/catalog';
import { formatPrice, FREE_SHIPPING_FROM } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import { getShopProducts } from '@/lib/shopCatalog';
import { modelPages } from '@/lib/models';
import { isConsumerProduct } from '@/lib/focus';
import { bladeOf, makeCategoryPath, makeFallback, makePages, type MakeCategory } from '@/lib/makeCategory';
import { BRAND_COPY } from '@/content/shopCopy';
import { withBase } from '@/lib/base';
import { SITE_CONFIG } from '@/config/site.config';
import s from '@/app/merk/[merk]/[model]/ModelPage.module.css';

/*
 * One make, one range ("sleutelbehuizing BMW"). Everything that differs per
 * make — how many, which buttons, blades, batteries, models, prices — is read
 * from the articles themselves, so no two pages say the same and none of them
 * promises a thing we do not sell.
 */

const DE = MARKET.id === 'de';
const WORD = DE
  ? { behuizingen: 'Schlüsselgehäuse', afstandsbedieningen: 'Funkschlüssel' }
  : { behuizingen: 'behuizing', afstandsbedieningen: 'afstandsbediening' };
/** The plural: in German both words keep their form. */
const WORDS = DE ? WORD : { behuizingen: 'behuizingen', afstandsbedieningen: 'afstandsbedieningen' };
const and = (xs: (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${DE ? 'und' : 'en'} ${xs[xs.length - 1]}`);
const buttonsText = (n: number) => (n === 1 ? (DE ? '1 Taste' : '1 knop') : `${n} ${DE ? 'Tasten' : 'knoppen'}`);

/** Values by how many articles carry them, most first. */
const tally = (xs: (string | null | undefined)[]) => {
  const n = new Map<string, number>();
  for (const x of xs) if (x) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([v]) => v);
};

async function load(merk: string, category: MakeCategory) {
  const all = await getShopProducts();
  const page = makePages(all, category).find((m) => m.makeSlug === merk);
  if (!page) return null;
  const { products } = page;
  // A loose rubber pad is not what a housing costs.
  const whole = products.filter((p) => p.buttons);
  const prices = (whole.length ? whole : products).map((p) => p.price!);
  return {
    ...page,
    from: Math.min(...prices),
    to: Math.max(...prices),
    buttons: [...new Set(products.map((p) => p.buttons).filter((b): b is number => Boolean(b)))].sort((a, b) => a - b),
    blades: tally(products.map(bladeOf)).slice(0, 6),
    freqs: tally(products.map((p) => p.frequency)).slice(0, 4),
    // The supplier writes "PCF 7945A / ID46 Crypto" five ways; only the chip names count.
    chips: tally(products.flatMap((p) => [...new Set((p.chip?.match(/\b(?:ID ?\d{2}|PCF ?\d{4}[A-Z]?)\b/g) ?? []).map((c) => c.replace(' ', '')))])).slice(0, 5),
    batteries: tally(products.map((p) => p.battery?.toUpperCase())).slice(0, 4),
    models: modelPages(all.filter(isConsumerProduct)).filter((m) => m.makeSlug === merk && m.products.some((p) => p.category === category)),
  };
}

export async function makeCategoryMetadata(merk: string, category: MakeCategory): Promise<Metadata> {
  const d = await load(merk, category);
  if (!d) return {};
  if (DE) {
    const about = [
      d.buttons.length ? `mit ${and(d.buttons)} ${d.buttons.length === 1 && d.buttons[0] === 1 ? 'Taste' : 'Tasten'}` : '',
      d.blades.length ? `Bart ${d.blades.slice(0, 3).join(', ')}` : '',
    ].filter(Boolean).join(', ');
    return {
      title: category === 'behuizingen' ? `${d.make} Schlüsselgehäuse kaufen` : `${d.make} Funkschlüssel kaufen`,
      description: `${d.products.length} ${WORDS[category]} für ${d.make}${about ? ` ${about}` : ''}, ab ${formatPrice(d.from)}. ${category === 'behuizingen' ? `Selbst umbauen, oder wir erledigen es für ${formatPrice(SERVICE_SURCHARGE.send_in)}.` : 'Vergleichen Sie mit Ihrem jetzigen Schlüssel.'}`,
      alternates: { canonical: `${SITE_CONFIG.domain}${makeCategoryPath(d.makeSlug, category)}` },
    };
  }
  const what = category === 'behuizingen' ? 'Sleutelbehuizing' : 'Autosleutel met afstandsbediening';
  const facts = [
    d.buttons.length ? `met ${and(d.buttons)} knoppen` : '',
    d.blades.length ? `baard ${d.blades.slice(0, 3).join(', ')}` : '',
  ].filter(Boolean).join(', ');
  return {
    title: `${what} ${d.make} kopen`,
    description: `${d.products.length} ${category} voor ${d.make}${facts ? ` ${facts}` : ''}, vanaf ${formatPrice(d.from)}. ${category === 'behuizingen' ? `Zelf overzetten, of wij doen het voor ${formatPrice(SERVICE_SURCHARGE.send_in)}.` : 'Zoek op kenteken welke past.'}`,
    alternates: { canonical: `${SITE_CONFIG.domain}${makeCategoryPath(d.makeSlug, category)}` },
  };
}

export default async function MakeCategoryPage({ merk, category }: { merk: string; category: MakeCategory }) {
  const d = await load(merk, category);
  if (!d) {
    // Stock comes and goes: a make that drops under the minimum still has its articles, as a filter.
    const to = makeFallback(merk, category);
    if (to) redirect(to);
    notFound();
  }
  const { make, makeSlug, products, buttons, blades, freqs, chips, batteries, models } = d;
  const word = WORD[category];
  const housing = category === 'behuizingen';
  const range = d.from === d.to ? formatPrice(d.from) : `${formatPrice(d.from)} ${DE ? 'bis' : 'tot'} ${formatPrice(d.to)}`;

  const groups = [
    ...buttons
      .map((n) => ({ id: `${DE ? 'tasten' : 'knoppen'}-${n}`, label: buttonsText(n), list: products.filter((p) => p.buttons === n) }))
      .sort((a, b) => b.list.length - a.list.length),
    { id: 'overig', label: DE ? 'Sonstige' : 'Overige', list: products.filter((p) => !p.buttons) },
  ].filter((g) => g.list.length);

  const faq = DE ? [
    {
      q: `Welches Modell passt zu meinem ${make}?`,
      a: `Vergleichen Sie mit Ihrem jetzigen Schlüssel: die Anzahl der Tasten${buttons.length > 1 ? ` (wir führen ${and(buttons)})` : ''}, die Form und den Schlüsselbart${housing ? '' : ', dazu Frequenz und Transponder'}. Unsicher? Senden Sie uns ein Foto Ihres Schlüssels per WhatsApp, dann suchen wir den passenden Artikel heraus.`,
    },
    ...(blades.length ? [{ q: `Welchen Schlüsselbart haben Schlüssel für ${make}?`, a: `In diesem Sortiment vor allem ${and(blades)}. Welchen Ihr Fahrzeug hat, hängt von Modell und Baujahr ab.` }] : []),
    ...(!housing && freqs.length ? [{ q: `Auf welcher Frequenz funken Schlüssel für ${make}?`, a: `${freqs.join(' oder ')}, je nach Modell und Baujahr. Wählen Sie dieselbe Frequenz wie bei Ihrem jetzigen Schlüssel.` }] : []),
    ...(!housing && chips.length ? [{ q: `Welcher Transponder steckt in Schlüsseln für ${make}?`, a: `Unter anderem ${and(chips)}. Der Transponder muss am Fahrzeug angelernt werden, bevor es startet.` }] : []),
    ...(batteries.length ? [{ q: `Welche Batterie gehört in Schlüssel für ${make}?`, a: `${and(batteries)}, je nach Ausführung.${housing ? ' Die Batterie ist beim Gehäuse nicht dabei.' : ''} Der Typ steht auf Ihrer alten Batterie.` }] : []),
    housing
      ? { q: `Muss mein ${make} neu angelernt werden?`, a: 'Nein, solange Sie Elektronik und Transponder aus Ihrem alten Schlüssel in das neue Gehäuse umsetzen.' }
      : { q: `Muss ein neuer Schlüssel für ${make} angelernt werden?`, a: 'Ja. Der Bart wird passend zu Ihrem Schloss gefräst und der Schlüssel mit einem Diagnosegerät an Ihrem Fahrzeug angelernt. Das Anlernen übernimmt eine Werkstatt oder ein Schlüsseldienst in Ihrer Nähe.' },
    {
      q: housing ? `Was kostet ein Schlüsselgehäuse für ${make}?` : `Was kostet ein Funkschlüssel für ${make}?`,
      a: `${d.from === d.to ? range : `Von ${range}`} inkl. MwSt.${housing ? ` Das Umsetzen der Elektronik durch uns kostet ${formatPrice(SERVICE_SURCHARGE.send_in)}, eine vollständige Reparatur ${formatPrice(SERVICE_SURCHARGE.repair)}. Das Einsenden Ihres alten Schlüssels zahlen Sie selbst.` : ''} Versandkostenfrei ab ${formatPrice(FREE_SHIPPING_FROM)}.`,
    },
  ] : [
    {
      q: `Welke ${word} past op mijn ${make}?`,
      a: `Vergelijk met uw huidige sleutel: het aantal knoppen${buttons.length > 1 ? ` (wij hebben ${and(buttons)})` : ''}, de vorm en de sleutelbaard${housing ? '' : ', de frequentie en de transponder'}. Twijfelt u? Stuur een foto van uw sleutel via WhatsApp, dan zoeken wij het voor u op.`,
    },
    ...(blades.length ? [{ q: `Welke sleutelbaard hebben ${make}-sleutels?`, a: `In dit assortiment vooral ${and(blades)}. Welke uw auto heeft, hangt af van model en bouwjaar.` }] : []),
    ...(!housing && freqs.length ? [{ q: `Op welke frequentie werkt een ${make}-afstandsbediening?`, a: `${freqs.join(' of ')}, afhankelijk van model en bouwjaar. Neem dezelfde frequentie als uw huidige sleutel.` }] : []),
    ...(!housing && chips.length ? [{ q: `Welke transponder zit in een ${make}-sleutel?`, a: `Onder meer ${and(chips)}. De transponder moet aan de auto worden ingeleerd voordat die start.` }] : []),
    ...(batteries.length ? [{ q: `Welke batterij hoort bij een ${make}-${word}?`, a: `${and(batteries)}, afhankelijk van het type.${housing ? ' De batterij zit niet bij de behuizing.' : ''} Het type staat op uw oude batterij.` }] : []),
    housing
      ? { q: `Moet mijn ${make} opnieuw worden ingeleerd?`, a: 'Nee, zolang u de elektronica en de transponder uit uw oude sleutel overzet in de nieuwe behuizing.' }
      : { q: `Moet een nieuwe ${make}-sleutel worden ingeleerd?`, a: `Ja. De baard wordt op uw slot gefreesd en de sleutel aan uw auto ingeleerd. Onze monteur doet dat in Nederland bij u aan huis voor ${formatPrice(SERVICE_SURCHARGE.mobile_tech)}.` },
    {
      q: `Wat kost een ${word} voor een ${make}?`,
      a: `Van ${range} inclusief btw.${housing ? ` Overzetten door ons kost ${formatPrice(SERVICE_SURCHARGE.send_in)}, een volledige reparatie ${formatPrice(SERVICE_SURCHARGE.repair)}. Het opsturen van uw oude sleutel betaalt u zelf.` : ''} In Nederland gratis verzending vanaf ${formatPrice(FREE_SHIPPING_FROM)}.`,
    },
  ];

  const base = SITE_CONFIG.domain;
  const url = `${base}${makeCategoryPath(makeSlug, category)}`;
  const label = facetLabel('category', category);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: DE ? 'Shop' : 'Webshop', item: base },
        { '@type': 'ListItem', position: 2, name: make, item: `${base}/${slug('merk')}/${makeSlug}` },
        { '@type': 'ListItem', position: 3, name: label, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${label} ${DE ? 'für' : 'voor'} ${make}`,
      itemListElement: products.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/${slug('product')}/${p.urlSlug}`, name: p.titleNl })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <div className={s.page}>
      {jsonLd.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x) }} />)}

      <section className={s.hero}>
        <div className={s.wrap}>
          <nav className={s.crumbs} aria-label={DE ? 'Brotkrümelnavigation' : 'Kruimelpad'}>
            <Link href="/">{DE ? 'Shop' : 'Webshop'}</Link> › <Link href={`/${slug('merk')}/${makeSlug}`}>{make}</Link> › <span>{label}</span>
          </nav>
          <div className={s.heroGrid}>
            <div>
              <h1>{DE ? `${WORDS[category]} für ${make}` : housing ? `Sleutelbehuizing voor uw ${make}` : `${make}-sleutel met afstandsbediening`}</h1>
              <p className={s.lead}>
                {products.length} {WORDS[category]} {DE ? 'für' : 'voor'} {make}, {DE ? 'ab' : 'vanaf'} <b>{formatPrice(d.from)}</b>.{' '}
                {DE ? (housing
                  ? 'Ihre eigene Elektronik und Ihr Chip kommen in das neue Gehäuse, deshalb muss Ihr Fahrzeug nicht neu angelernt werden.'
                  : 'Schlüssel mit Gehäuse, Elektronik und Bart, wenn Ihr Schlüssel verloren oder defekt ist. Steckt kein Transponderchip darin, steht das beim Artikel.'
                ) : housing
                  ? 'Uw eigen elektronica en chip gaan over in de nieuwe behuizing, dus uw auto hoeft niet opnieuw te worden ingeleerd.'
                  : 'Een complete sleutel met behuizing, elektronica en baard, voor als uw sleutel kwijt of defect is.'}
              </p>
              <ul className={s.facts}>
                {buttons.length > 0 && <li><span>{DE ? 'Tasten' : 'Knoppen'}</span>{buttons.join(' · ')}</li>}
                {blades.length > 0 && <li><span>{DE ? 'Schlüsselbart' : 'Sleutelbaard'}</span>{blades.join(' · ')}</li>}
                {!housing && freqs.length > 0 && <li><span>{DE ? 'Frequenz' : 'Frequentie'}</span>{freqs.join(' · ')}</li>}
                {!housing && chips.length > 0 && <li><span>Transponder</span>{chips.join(' · ')}</li>}
                {batteries.length > 0 && <li><span>{DE ? 'Batterie' : 'Batterij'}</span>{batteries.join(' · ')}</li>}
              </ul>
            </div>
            <HeroSearch />
          </div>
        </div>
      </section>

      <div className={s.wrap}>
        {groups.length > 1 && (
          <nav className={s.jump} aria-label={DE ? 'Anzahl Tasten' : 'Aantal knoppen'}>
            {groups.map((g) => <a key={g.id} href={`#${g.id}`}>{g.label} <span>{g.list.length}</span></a>)}
          </nav>
        )}

        {housing && (
          <p className={s.repair}>
            {DE
              ? <span><b>Lieber nicht selbst umbauen?</b> Senden Sie uns Ihren Schlüssel, wir reparieren ihn für {formatPrice(SERVICE_SURCHARGE.repair)} zzgl. Gehäuse.</span>
              : <span><b>Liever niet zelf overzetten?</b> Stuur uw {make}-sleutel op, wij repareren hem voor {formatPrice(SERVICE_SURCHARGE.repair)} + de behuizing.</span>}
            <Link href={`/${slug('reparatie')}?merk=${makeSlug}`}>{DE ? 'Schlüssel reparieren lassen' : 'Laat uw sleutel repareren'}</Link>
          </p>
        )}

        {groups.map((g) => (
          <section key={g.id} id={g.id} className={s.group}>
            <h2>{DE
              ? (g.id === 'overig' ? `Weitere ${WORDS[category]} für ${make}` : `${WORDS[category]} für ${make} mit ${buttonsText(g.list[0].buttons!)}`)
              : (g.id === 'overig' ? `Overige ${category} voor ${make}` : `${make}-${word} met ${g.label}`)}</h2>
            <div className={s.grid}>
              {g.list.map((p) => (
                <ProductCard
                  key={p.id}
                  slug={p.slug}
                  urlSlug={p.urlSlug}
                  title={p.titleNl}
                  category={label}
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

        {models.length > 0 && (
          <section className={s.group}>
            <h2>{DE ? `Nach ${make}-Modell suchen` : `Zoek op uw ${make}-model`}</h2>
            <nav className={s.jump} aria-label={DE ? `Modelle von ${make}` : `Modellen van ${make}`}>
              {models.map((m) => <Link key={m.modelSlug} href={`/${slug('merk')}/${makeSlug}/${m.modelSlug}`}>{m.model}</Link>)}
            </nav>
          </section>
        )}

        <section className={s.faq}>
          <h2>{DE ? `Häufige Fragen zu ${housing ? 'Schlüsselgehäusen' : 'Funkschlüsseln'} für ${make}` : `Veelgestelde vragen over de ${make}-${word}`}</h2>
          {BRAND_COPY[make] && <p>{BRAND_COPY[make].sections[0].p}</p>}
          {faq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <p className={s.back}><Link href={`/${slug('merk')}/${makeSlug}`}>← {DE ? 'Alles für' : 'Alles voor'} {make}</Link> · <Link href={categoryPath(category)}>{label} {DE ? 'für alle Marken' : 'van alle merken'}</Link></p>
      </div>
    </div>
  );
}
