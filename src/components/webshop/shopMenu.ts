import { MARKET, slug as marketSlug, categoryPath } from '@/config/market';
import { t } from '@/i18n';
import counts from '@/lib/navCounts.json';
import brands from '@/lib/brands.json';
import { makeCategoryPath, type MakeCategory } from '@/lib/makeCategory';
import { slugify } from '@/lib/utils';

/**
 * The shop menu, in one place.
 *
 * What it replaced was fifteen flat links in a strip that ran off the edge of
 * a 1440px screen: Merken, Autosleutels, Behuizingen, Behuizingen
 * (AccessFobs), Batterijen, Printplaten, Smart Keys, Overige sleutels,
 * Transponders, Noodsleutels, Universal Keys, Xhorse accessoires, Autel
 * accessoires, OBDSTAR accessoires, Zed-FULL accessoires, Aanbiedingen. Every
 * range we added made it worse, and the last four were unreachable.
 *
 * Six headings now, each opening one panel. The grouping is how a locksmith
 * thinks about the job — a whole key, a housing, the electronics inside, a
 * universal to programme, the tools — not how our categories happen to be
 * named.
 *
 * Counts come from the catalogue at build time (scripts/build-catalog.mjs
 * writes navCounts.json), so an entry can never promise a range that turns
 * out to be empty: a link with nothing behind it is dropped before render.
 */

const CATEGORY_COUNTS = (counts as { categories: Record<string, number> }).categories;
const SUBCATEGORY_COUNTS = (counts as { subcategories: Record<string, number> }).subcategories;

export interface MenuLink {
  label: string;
  href: string;
  /** Left out where the live number can differ from the build's. */
  count?: number;
  /** A real photo of one article behind the link. */
  image?: string;
  /** One line under the label, in the wider panels. */
  note?: string;
}

export interface MenuGroup {
  label: string;
  /**
   * A real product photo for this group.
   *
   * Coolblue puts a picture beside every menu row because a shopper
   * recognises the thing faster than they read the word. Here it does more
   * than that: a customer often cannot name what they have — klapsleutel,
   * smart key, transponder, behuizing — and picking by sight is the whole
   * diagnostic. The picture is not decoration on this shop, it is the
   * cheapest way to stop a wrong order.
   */
  image?: string;
  /** Where the heading itself goes — every heading is a real page. */
  href: string;
  /** Rendered as a brand grid rather than a list of links. */
  variant?: 'brands';
  /** `wide`: brand tiles, three abreast. `pills`: one-word choices side by side. */
  columns: { title?: string; look?: 'wide' | 'pills'; links: MenuLink[] }[];
}

const byCategory = (label: string, slug: string, note?: string): MenuLink | null => {
  const count = CATEGORY_COUNTS[slug] ?? 0;
  return count ? { label, href: categoryPath(slug), count, note } : null;
};

const bySubcategory = (label: string, name: string, note?: string): MenuLink | null => {
  const count = SUBCATEGORY_COUNTS[name] ?? 0;
  return count
    ? { label, href: `/${marketSlug('catalogus')}?subcategory=${encodeURIComponent(name)}`, count, note }
    : null;
};

const keep = (...links: (MenuLink | null)[]): MenuLink[] => links.filter((l): l is MenuLink => Boolean(l));

/** The makes with the most articles in a range, alphabetically: a customer looks for their own car. */
const byMake = (category: MakeCategory): MenuLink[] =>
  Object.entries(counts.makes[category] as Record<string, number>)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([make]) => ({
      label: make,
      href: makeCategoryPath(slugify(make), category),
      image: (counts.photos[category] as Record<string, string>)[make],
    }))
    .sort((a, b) => a.label.localeCompare(b.label, MARKET.htmlLang));

const byButtons = (category: 'behuizingen'): MenuLink[] =>
  Object.keys(counts.buttons[category]).map((n) => ({
    label: `${n} ${n === '1' ? t('menu.button') : t('menu.buttons')}`,
    href: `${categoryPath(category)}?buttons=${n}`,
  }));

export const MENU: MenuGroup[] = [
  {
    label: t('menu.carKeys'),
    image: '/images/products/p-c1b4c9c216ce.webp',
    href: categoryPath('afstandsbedieningen'),
    columns: [
      {
        title: t('menu.col.byType'),
        links: keep(
          byCategory(t('menu.remoteKeys'), 'afstandsbedieningen', t('menu.remoteKeys.note')),
          bySubcategory(t('menu.smartKeys'), 'smart key', t('menu.smartKeys.note')),
          bySubcategory(t('menu.transponderKeys'), 'transpondersleutel', t('menu.transponderKeys.note')),
          bySubcategory(t('menu.noImmo'), 'sleutel zonder startonderbreker'),
          byCategory(t('menu.transponderKeys'), 'transpondersleutels', t('menu.transponderKeys.note')),
          byCategory(t('menu.noImmo'), 'sleutels-zonder-chip', t('menu.noImmo.note')),
          byCategory(t('menu.emergency'), 'noodsleutels', t('menu.emergency.note')),
          byCategory(t('menu.motorcycle'), 'motorsleutels', t('menu.motorcycle.note')),
          byCategory(t('menu.otherKeys'), 'overige-sleutels')
        ),
      },
      { title: t('menu.col.remotesByMake'), look: 'wide', links: byMake('afstandsbedieningen') },
    ],
  },
  {
    label: t('menu.shells'),
    image: '/images/products/p-df1b6316315e.webp',
    href: categoryPath('behuizingen'),
    columns: [
      { title: t('menu.col.chooseMake'), look: 'wide', links: byMake('behuizingen') },
      {
        title: t('menu.col.straightTo'),
        links: keep(
          byCategory(t('menu.allShells'), 'behuizingen', t('menu.allShells.note')),
          { label: t('link.repair'), href: `/${marketSlug('reparatie')}`, note: t('menu.repair.note') },
          byCategory(t('menu.batteries'), 'batterijen', t('menu.batteries.extra'))
        ),
      },
      { title: t('menu.col.buttons'), look: 'pills', links: byButtons('behuizingen') },
    ],
  },
  {
    label: t('menu.parts'),
    image: '/images/products/p-ab54e13e9338.webp',
    href: categoryPath('printplaten'),
    columns: [
      {
        title: t('menu.col.inKey'),
        links: keep(
          byCategory(t('menu.pcb'), 'printplaten', t('menu.pcb.note')),
          byCategory(t('menu.transponders'), 'transponders', t('menu.transponders.note')),
          byCategory(t('menu.batteries'), 'batterijen', t('menu.batteries.note')),
          byCategory(t('menu.blades'), 'sleutelbaarden', t('menu.blades.note'))
        ),
      },
    ],
  },
  {
    label: t('menu.universal'),
    image: '/images/products/p-ec063bab16a0.webp',
    href: categoryPath('universal-remotes'),
    columns: [
      {
        title: t('menu.col.byToolBrand'),
        links: keep(
          bySubcategory('Xhorse', 'Xhorse universal'),
          bySubcategory('KeyDIY', 'KeyDIY universal'),
          bySubcategory('Autel', 'Autel universal'),
          bySubcategory('IEA', 'IEA universal'),
          bySubcategory(t('menu.universalRemotes'), 'universele afstandsbediening'),
          byCategory(t('menu.viewAll'), 'universal-remotes')
        ),
      },
    ],
  },
  {
    // Workshop stock, named for who it is for (see src/lib/focus.ts).
    label: t('menu.trade'),
    href: categoryPath('accessoires'),
    columns: [
      {
        title: t('menu.col.accessoriesByBrand'),
        links: keep(
          bySubcategory(t('menu.acc.xhorse'), 'Xhorse accessoires', t('menu.acc.xhorse.note')),
          bySubcategory(t('menu.acc.zedfull'), 'Zed-FULL accessoires'),
          bySubcategory(t('menu.acc.autel'), 'Autel accessoires'),
          bySubcategory(t('menu.acc.obdstar'), 'OBDSTAR accessoires')
        ),
      },
      {
        title: t('menu.col.workshop'),
        links: keep(
          byCategory(t('menu.programmers'), 'programmeerapparatuur', t('menu.programmers.note')),
          byCategory(t('menu.handTools'), 'gereedschap'),
          bySubcategory(t('menu.garageOpeners'), 'garageopener'),
          bySubcategory(t('menu.microswitch'), 'microtaster & antenne'),
          byCategory(t('menu.allAccessories'), 'accessoires')
        ),
      },
    ],
  },
  {
    label: t('menu.brands'),
    href: `/${marketSlug('merken')}`,
    variant: 'brands',
    columns: [],
  },
];

/** The makes with the most products, for the brand panel. */
export const TOP_BRANDS = [...(brands as { make: string; count: number }[])]
  .sort((a, b) => b.count - a.count)
  .slice(0, 18);
