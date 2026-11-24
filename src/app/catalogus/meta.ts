import { t } from '@/i18n';
import { alternatesFor, categoryAlternates } from '@/config/alternates';
import { slug, categoryPath } from '@/config/market';
import type { Metadata } from 'next';
import { facetLabel, type Filters } from '@/lib/catalog';
import { SITE_CONFIG } from '@/config/site.config';
import { slugify } from '@/lib/utils';

type Params = Record<string, string | string[] | undefined>;

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const buttons = one('buttons');
  return {
    category: one('category'),
    subcategory: one('subcategory'),
    make: one('make'),
    manufacturer: one('manufacturer'),
    condition: one('condition'),
    buttons: buttons ? Number(buttons) : undefined,
    frequency: one('frequency'),
    chip: one('chip'),
    blade: one('blade'),
    keyType: one('keyType'),
    electronics: one('electronics'),
    q: one('q'),
  };
}

/**
 * One indexable URL per category and per car make (/categorie/x, /merk/x);
 * every other filter, sort or page combination is noindex with a canonical
 * back to the clean view it narrows.
 */
export function catalogMetadata(sp: Params, path?: string): Metadata {
  const f = parseFilters(sp);
  const extra = Object.keys(sp).filter((k) => !['category', 'make'].includes(k) && sp[k]);
  const onlyCategory = f.category && !f.make;
  const onlyMake = f.make && !f.category;

  const title = onlyCategory
    ? `${facetLabel('category', f.category!)} ${t('meta.cat.buy')}`
    : onlyMake
      ? `${t('meta.cat.forMake')} ${f.make}`
      : f.make && f.category
        ? `${facetLabel('category', f.category)} ${t('meta.for')} ${f.make}`
        : t('meta.cat.default');
  const canonical =
    /*
     * Canonical must use this market's public spelling. Emitting /categorie on
     * the German build would point the canonical at a URL that 301s to
     * /kategorie — telling Google the preferred URL is one we redirect away.
     */
    path ?? (onlyCategory ? categoryPath(f.category!) : onlyMake ? `/${slug('merk')}/${slugify(f.make!)}` : `/${slug('catalogus')}`);
  const noindex = Boolean(extra.length || (f.category && f.make) || (!path && (f.category || f.make)));

  return {
    title,
    description: onlyMake
      ? `${t('meta.cat.makeDesc')} ${f.make}. ${t('meta.cat.makeDesc2')}`
      : t('catalogue.metaIntro'),
    /*
     * hreflang only where the counterpart is genuinely the same page: the
     * catalogue, a category and a brand all exist in both markets off the
     * same catalogue data. Advice and legal pages deliberately get none.
     */
    alternates: {
      canonical: `${SITE_CONFIG.domain}${canonical}`,
      // noindex views (filters, sort, pages) are not part of a language cluster.
      languages: noindex
        ? undefined
        : onlyCategory
          ? categoryAlternates(f.category!)
          : onlyMake
            ? alternatesFor(['merk', slugify(f.make!)])
            : alternatesFor(['catalogus']),
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
