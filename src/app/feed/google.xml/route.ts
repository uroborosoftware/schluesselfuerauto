import { getShopProducts } from '@/lib/shopCatalog';
import { buildFeed, renderFeed } from '@/lib/googleFeed';

/*
 * Product feed for Google Merchant Center (and any feed tool that reads the
 * Google format, e.g. Channable for Marktplaats Admarkt). Same products and
 * prices as the shop itself: getShopProducts already drops hidden, trade-only
 * and out-of-stock items. Which of those go in, how each item's id, brand and
 * identifiers are stated, and why: src/lib/googleFeed.ts.
 */
export const revalidate = 3600;

export async function GET() {
  const { items } = buildFeed(await getShopProducts());

  return new Response(renderFeed(items), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600' },
  });
}
