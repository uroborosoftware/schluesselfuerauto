import { NextResponse, type NextRequest } from 'next/server';
import { SITE_ORIGINS, slug } from '@/config/market';
import productSlugs from '@/lib/product-slug-redirects.json';

/*
 * German build only (see rewrites() in next.config.ts): /product/<slug> is the Dutch route name and
 * 301s to the German one, with the German product slug when there is one. Lives here instead of
 * src/proxy.ts because Node middleware is not used on the Cloudflare Workers deployment.
 */
const germanSlugs = new Map(Object.entries(productSlugs));

export function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return params.then(({ path: [oldSlug, ...rest] }) => {
    const target = [slug('product'), germanSlugs.get(oldSlug) ?? oldSlug, ...rest].join('/');
    return NextResponse.redirect(new URL(`/${target}${request.nextUrl.search}`, SITE_ORIGINS.de), 301);
  });
}
export const HEAD = GET;
