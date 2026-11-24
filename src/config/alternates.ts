import 'server-only';
import { categorySlug, MARKETS, SITE_ORIGINS, type MarketId } from './market';
import nlIndexablePaths from '../data/nl-indexable-paths.json';

// Refresh from the Dutch shop's /webshop/sitemap.xml when its published routes change.
const dutchIndexablePaths = new Set(nlIndexablePaths);

/**
 * Reciprocal hreflang for a page that genuinely exists in both markets.
 *
 * `keys` are the slug keys of the path segments, `rest` whatever follows
 * (the public category or product slug for each market).
 *
 * Use this ONLY where a real counterpart exists — the catalogue, categories,
 * brands and products. The advice articles are different sets written for
 * different search demand, and the legal pages are different law; pointing
 * hreflang at a page that is not the same page is worse than sending no
 * signal at all, because Google may swap the wrong URL into results.
 */
export function alternatesFor(keys: string[], rest: string | Record<MarketId, string> = ''): Record<string, string> | undefined {
  const dutchPath = keys.map((key) => MARKETS.nl.slugs[key] ?? key).join('/');
  const dutchTail = typeof rest === 'string' ? rest : rest.nl;
  if (!dutchIndexablePaths.has(`${dutchPath ? `/${dutchPath}` : ''}${dutchTail}`)) return undefined;
  const out: Record<string, string> = {};
  for (const id of Object.keys(MARKETS) as MarketId[]) {
    const path = keys.map((k) => MARKETS[id].slugs[k] ?? k).join('/');
    const tail = typeof rest === 'string' ? rest : rest[id];
    out[MARKETS[id].inLanguage] = `${SITE_ORIGINS[id]}${path ? `/${path}` : ''}${tail}`;
  }
  /*
   * x-default is the same URL in both markets' clusters (the German one), so the two
   * sites declare an identical set — a per-build x-default would make them disagree.
   */
  out['x-default'] = out[MARKETS.de.inLanguage];
  return out;
}

/** hreflang for a category page: the Dutch side uses the category id, the German side its German spelling. */
export const categoryAlternates = (cat: string) =>
  alternatesFor(['categorie'], { nl: `/${categorySlug(cat, 'nl')}`, de: `/${categorySlug(cat, 'de')}` });
