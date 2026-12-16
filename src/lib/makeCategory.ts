import { MARKET, categorySlug, slug } from '@/config/market';
import { slugify } from '@/lib/utils';
import brands from '@/lib/brands.json';
import type { ShopProduct } from '@/lib/shopCatalog';

/*
 * "Behuizing voor mijn BMW": one page per make for the two ranges people search
 * that way. Fewer than five articles is a thin page, so those stay a filter.
 */
export const MAKE_CATEGORIES = ['behuizingen', 'afstandsbedieningen'] as const;
export type MakeCategory = (typeof MAKE_CATEGORIES)[number];
export const MIN_PER_MAKE = 5;

/** /marke/bmw/gehaeuse, /merk/bmw/behuizingen. */
export const makeCategoryPath = (makeSlug: string, category: MakeCategory) => `/${slug('merk')}/${makeSlug}/${categorySlug(category)}`;

export const isMakeCategory = (c: string | null | undefined): c is MakeCategory => MAKE_CATEGORIES.includes(c as MakeCategory);

export interface MakePage { make: string; makeSlug: string; products: ShopProduct[]; photo: string | null }

/** Every make with a page of its own in this range, A–Z; its own articles first, then cheapest first. */
export function makePages(all: ShopProduct[], category: MakeCategory): MakePage[] {
  const range = all.filter((p) => p.category === category);
  return (brands as { make: string }[])
    .map(({ make }) => {
      const own = (p: ShopProduct) => Number(p.makes[0] !== make);
      const products = range.filter((p) => p.makes.includes(make)).sort((a, b) => own(a) - own(b) || a.price! - b.price!);
      const clean = products.filter((p) => p.image && p.cleanPhoto);
      return { make, makeSlug: slugify(make), products, photo: (clean.find((p) => (p.buttons ?? 0) >= 2) ?? clean[0])?.image ?? null };
    })
    .filter((m) => m.products.length >= MIN_PER_MAKE)
    .sort((a, b) => a.make.localeCompare(b.make, MARKET.htmlLang));
}

/** The blade profile ("HU66") out of the specs; the supplier's own words around it stay out. */
export const bladeOf = (p: Pick<ShopProduct, 'blade' | 'specs'>) =>
  [p.blade, ...(p.specs ?? []).filter(([k]) => /baard|rohling|profiel/i.test(k)).map(([, v]) => v)]
    .map((v) => v?.match(/\b[A-Z]{2,4}\d{1,3}[A-Z]{0,2}\b/)?.[0])
    .find(Boolean) ?? null;

/** Where a make's link goes when it has too few articles for a page: the make page, on that range. */
export const makeFallback = (makeSlug: string, category: MakeCategory) =>
  (brands as { make: string }[]).some((b) => slugify(b.make) === makeSlug) ? `/${slug('merk')}/${makeSlug}?category=${category}` : null;
