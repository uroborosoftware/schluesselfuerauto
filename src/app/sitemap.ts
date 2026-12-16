import { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site.config';
import { slug, categoryPath } from '@/config/market';
import { getShopProducts } from '@/lib/shopCatalog';
import brands from '@/lib/brands.json';
import { slugify } from '@/lib/utils';
import { modelPages } from '@/lib/models';
import { ADVIES } from '@/content/advies';
import { isConsumerProduct, isProCategory } from '@/lib/focus';
import { MAKE_CATEGORIES, makeCategoryPath, makePages } from '@/lib/makeCategory';

// Keep sitemap availability in sync with the catalogue's publication overrides.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_CONFIG.domain;
  /*
   * Built from slug keys, not literals: on the German build these must emit the
   * German spellings. A sitemap listing /catalogus while the site serves
   * /katalog hands Google the exact URLs that 301 away, which is the one thing
   * a sitemap must never do.
   */
  const pages = [
    '',
    ...['catalogus', 'merken', 'aanbiedingen', 'reparatie', 'contact', 'verzending-en-retour', 'advies',
      'veelgestelde-vragen', 'bestellen', 'betaalmethoden', 'over-ons', 'zakelijk-bestellen',
      'algemene-voorwaarden', 'privacybeleid', 'cookiebeleid'].map((k) => `/${slug(k)}`),
  ];
  // Only what a car owner buys; workshop stock is for sale but not advertised.
  const products = (await getShopProducts()).filter(isConsumerProduct);
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))] as string[];
  const shownCategories = categories.filter((c) => !isProCategory(c));
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, priority: p === '' ? 1 : 0.6 })),
    ...shownCategories.map((c) => ({ url: `${base}${categoryPath(c)}`, priority: 0.8 })),
    ...(brands as { make: string }[]).map((b) => ({ url: `${base}/${slug('merk')}/${slugify(b.make)}`, priority: 0.8 })),
    ...MAKE_CATEGORIES.flatMap((c) => makePages(products, c).map((m) => ({ url: `${base}${makeCategoryPath(m.makeSlug, c)}`, priority: 0.8 }))),
    ...ADVIES.map((a) => ({ url: `${base}/${slug('advies')}/${a.slug}`, lastModified: a.updated, priority: 0.6 })),
    ...modelPages(products).map((m) => ({ url: `${base}/${slug('merk')}/${m.makeSlug}/${m.modelSlug}`, priority: 0.75 })),
    ...products.map((p) => ({
      url: `${base}/${slug('product')}/${p.urlSlug}`,
      images: p.image ? [new URL(p.image, SITE_CONFIG.origin).href] : undefined,
      priority: 0.7,
    })),
  ];
}
