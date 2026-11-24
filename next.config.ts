import type { NextConfig } from 'next';
import { MARKET_ID, SITE_ORIGINS, slug, germanSlugPairs, germanCategoryPairs } from './src/config/market';

/*
 * German build only: every host except the production one is noindex. The flag in site.config.ts
 * cannot see the request host, and a preview / workers.dev deployment is the same build.
 */
const PROD_HOST = new URL(SITE_ORIGINS.de).hostname;

const nextConfig: NextConfig = {
  // Set to /webshop when the shop is served at www.autosleutel24.nl/webshop through a rewrite on the main site.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  // Review photos are shrunk in the browser to ~300 KB each; three plus the form fit in 4 MB (Vercel caps a request at 4.5 MB).
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
      /*
       * The shop is served at www.autosleutel24.nl/webshop through the main
       * site's rewrite, so the browser's Origin is the main domain while this
       * deployment's host is its own. Next refuses a server action whose
       * Origin does not match the host — every form here (reviews, business
       * login) failed with a 500 on the live site and worked locally.
       */
      /*
       * Both German spellings are registered: schluesselfuerauto.de is the
       * primary and schluesselfurauto.de ('fur') is held defensively and 301s
       * to it at the DNS/host layer. Both are listed because a server action
       * whose Origin is not here returns 500 — the failure this block already
       * documents for the Dutch site.
       */
      allowedOrigins: [
        'www.autosleutel24.nl', 'autosleutel24.nl',
        'schluesselfuerauto.de', 'www.schluesselfuerauto.de',
        'schluesselfurauto.de', 'www.schluesselfurauto.de',
      ],
    },
  },
  // Product photos are already WebP and can be served directly.
  images: { unoptimized: true },
  // Make slugs used to drop accented letters (citron, koda); keep the old URLs working.
  async redirects() {
    const brandRoute = slug('merk');
    return [
      ...[...new Set(['merk', brandRoute])].flatMap((route) =>
        [['citron', 'citroen'], ['koda', 'skoda']].map(([old, current]) => ({
          source: `/${route}/${old}/:path*`,
          destination: `/${brandRoute}/${current}/:path*`,
          statusCode: 301,
        })),
      ),
      /*
       * German build only: the Dutch spelling of every renamed route 301s to
       * the German one. This is not cosmetic — array-form rewrites are applied
       * AFTER the filesystem check, so without these redirects /catalogus and
       * /katalog would both serve the same page and the German site would
       * publish its whole catalogue twice over.
       *
       * No loop, and this is checked rather than assumed: the documented
       * routing order (node_modules/next/dist/docs/.../rewrites.md) is
       * 2. redirects -> 6. afterFiles rewrites, and step 6 re-checks dynamic
       * routes/static files after a match, NOT redirects. The pipeline runs
       * once per request, so a rewrite at 6 never rewinds to 2.
       */
      /*
       * Categories first (first match wins): both the Dutch id and the Dutch route spelling
       * land on the German category slug in one hop, before the generic /categorie → /kategorie rule.
       */
      ...(MARKET_ID === 'de'
        ? germanCategoryPairs().flatMap(({ de, nl }) => [
            { source: `/categorie/${nl}`, destination: `/kategorie/${de}`, statusCode: 301 },
            { source: `/kategorie/${nl}`, destination: `/kategorie/${de}`, statusCode: 301 },
          ])
        : []),
      ...(MARKET_ID === 'de'
        ? germanSlugPairs().filter(({ nl }) => nl !== 'product').flatMap(({ de, nl }) => [
            { source: `/${nl}/:path*`, destination: `/${de}/:path*`, statusCode: 301 },
          ])
        : []),
    ];
  },

  /*
   * German URLs over the Dutch route tree. The route folders stay Dutch — one
   * route tree, one set of pages — and only the public spelling changes, so a
   * German page can never drift from its Dutch counterpart.
   */
  async rewrites() {
    if (MARKET_ID !== 'de') return [];
    return {
      // Legacy Dutch /product/<slug> URLs 301 before the filesystem check (handler: api/legacy-product).
      beforeFiles: [{ source: '/product/:path+', destination: '/api/legacy-product/:path+' }],
      afterFiles: [
        // German category slug → category id; before the generic /kategorie rule below.
        ...germanCategoryPairs().map(({ de, nl }) => ({ source: `/kategorie/${de}`, destination: `/categorie/${nl}` })),
        ...germanSlugPairs().flatMap(({ de, nl }) => [
          { source: `/${de}`, destination: `/${nl}` },
          { source: `/${de}/:path*`, destination: `/${nl}/:path*` },
        ]),
      ],
    };
  },
  async headers() {
    return [
      ...(MARKET_ID === 'de'
        ? [{
            source: '/(.*)',
            ...(process.env.SHOP_INDEXABLE === '0' ? {} : {
              missing: [{ type: 'host' as const, value: PROD_HOST.replaceAll('.', '\\.') }],
            }),
            headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
          }]
        : []),
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
          /*
           * A Content-Security-Policy was added here (23 Oct) and reverted
           * the same day: confirmed, via real console CSP violations on the
           * live service site (this app shares the exact same policy), that
           * it silently blocked GA4 (region1.google-analytics.com, not
           * www.google-analytics.com), Clarity (s.clarity.ms, not the host
           * guessed), and most of Google Ads' conversion/remarketing pixels
           * for hours. See next.config.ts in the autoslutel repo for the
           * full account. Re-add only as Content-Security-Policy-Report-Only
           * first, watched for a few days, before ever enforcing again.
           */
        ],
      },
    ];
  },
};

export default nextConfig;
