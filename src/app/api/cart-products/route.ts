import { NextResponse } from 'next/server';
import { getShopProducts, toCartProduct } from '@/lib/shopCatalog';
import { isB2B } from '@/lib/b2b';

/**
 * What the basket panel needs to know about the articles in it: the same
 * fields the basket page gets from the server, for these articles only. The
 * panel opens on every page, and the whole catalogue must not travel with it.
 */
export async function GET(req: Request) {
  const slugs = new Set((new URL(req.url).searchParams.get('slugs') ?? '').split(',').slice(0, 50));
  const products = await getShopProducts((await isB2B()) ? 'all' : 'public');
  return NextResponse.json(products.filter((p) => slugs.has(p.slug)).map(toCartProduct), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
