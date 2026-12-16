import { slug, MARKET } from '@/config/market';
import React from 'react';
import Link from 'next/link';
import { facetLabel, type CatalogProduct } from '@/lib/catalog';
import { slugify } from '@/lib/utils';
import { isMakeCategory, makeCategoryPath, MIN_PER_MAKE } from '@/lib/makeCategory';
import s from './BrandCategoryPicker.module.css';

/*
 * "Ik rijd een Opel" is where most visits start. Before a list of 109 parts,
 * the visitor picks what kind of part — and the one line under each tile says
 * which one they need, because "behuizing" and "afstandsbediening" mean the
 * same thing to most drivers until someone tells them the difference.
 *
 * Order is what people come for first, not what the catalogue holds most of.
 */
const DE = MARKET.id === 'de';
const ORDER: [string, string][] = ([
  ['afstandsbedieningen', 'Complete sleutel met knoppen en elektronica', 'Kompletter Schlüssel mit Tasten und Elektronik'],
  ['smart-keys', 'Keyless: de auto opent en start zonder sleutel', 'Keyless: Das Auto öffnet und startet ohne Schlüssel in der Hand'],
  ['behuizingen', 'Alleen de buitenkant — uw eigen elektronica gaat erin', 'Nur die Hülle – Ihre eigene Elektronik kommt hinein'],
  ['transpondersleutels', 'Sleutel met chip, zonder knoppen', 'Schlüssel mit Chip, ohne Tasten'],
  ['sleutels-zonder-chip', 'Gewone sleutel voor deur of contact', 'Einfacher Schlüssel für Tür oder Zündschloss'],
  ['noodsleutels', 'Losse noodsleutel voor in uw smart key', 'Einzelner Notschlüssel für Ihren Smart Key'],
  ['printplaten', 'Elektronica voor in een behuizing', 'Elektronik für ein Gehäuse'],
  ['universal-remotes', 'Universeel, in te leren met een programmeerapparaat', 'Universell, mit Programmiergerät anzulernen'],
  ['sleutelbaarden', 'Losse baard voor een klapsleutel', 'Einzelner Bart für einen Klappschlüssel'],
  ['batterijen', 'Nieuwe batterij voor uw sleutel', 'Neue Batterie für Ihren Schlüssel'],
  ['transponders', 'Losse chip voor een nieuwe sleutel', 'Einzelner Chip für einen neuen Schlüssel'],
  ['accessoires', 'Kabels, adapters en andere extra’s', 'Kabel, Adapter und weiteres Zubehör'],
  ['gereedschap', 'Gereedschap voor sleutelwerk', 'Werkzeug für Schlüsselarbeiten'],
  ['motorsleutels', 'Sleutels voor scooter en motor', 'Schlüssel für Roller und Motorrad'],
] as const).map(([k, nl, de]) => [k, DE ? de : nl]);
const rank = (c: string) => { const i = ORDER.findIndex(([k]) => k === c); return i < 0 ? 99 : i; };

export default function BrandCategoryPicker({ make, products, active }: { make: string; products: CatalogProduct[]; active?: string }) {
  const mine = products.filter((p) => p.category && p.makes.some((m) => m.toLowerCase() === make.toLowerCase()));
  const groups = new Map<string, CatalogProduct[]>();
  for (const p of mine) groups.set(p.category!, [...(groups.get(p.category!) ?? []), p]);
  const tiles = [...groups].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1].length - a[1].length);
  if (tiles.length < 2) return null;

  const base = `/${slug('merk')}/${slugify(make)}`;
  const to = (cat: string, n: number) => (isMakeCategory(cat) && n >= MIN_PER_MAKE ? makeCategoryPath(slugify(make), cat) : `${base}?category=${cat}`);

  // Once chosen, the tiles shrink to one row of pills: the products are what the visitor came for now.
  if (active) {
    return (
      <nav className={s.pills} aria-label={DE ? `Weitere Kategorien für ${make}` : `Andere categorieën voor ${make}`}>
        <Link href={base} className={s.pill}>{DE ? 'Alle' : 'Alles'} ({mine.length})</Link>
        {tiles.map(([cat, list]) => (
          <Link key={cat} href={active === cat ? base : to(cat, list.length)} className={`${s.pill} ${active === cat ? s.pillOn : ''}`} aria-current={active === cat ? 'true' : undefined}>
            {facetLabel('category', cat)} <span>{list.length}</span>
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <section className={s.picker} aria-label={DE ? `Kategorie für ${make} wählen` : `Kies een categorie voor ${make}`}>
      <h2 className={s.title}>{DE ? `Was suchen Sie für Ihren ${make}?` : `Wat zoekt u voor uw ${make}?`}</h2>
      <div className={s.row}>
        {tiles.map(([cat, list]) => {
          // A part for this make, with a clean photo if there is one: the tile shows their kind of key.
          const photo = (list.find((p) => p.cleanPhoto && p.image) ?? list.find((p) => p.image))?.image;
          const on = active === cat;
          return (
            <Link key={cat} href={on ? base : to(cat, list.length)} className={`${s.tile} ${on ? s.on : ''}`} aria-current={on ? 'true' : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt="" loading="lazy" width={120} height={120} /> : <span className={s.noimg} />}
              <strong>{facetLabel('category', cat)}</strong>
              <small>{ORDER.find(([k]) => k === cat)?.[1] ?? ''}</small>
              <span className={s.count}>{list.length} {DE ? 'Artikel' : list.length === 1 ? 'artikel' : 'artikelen'}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
