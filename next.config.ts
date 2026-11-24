import type { NextConfig } from 'next';
import { MARKET_ID, germanSlugPairs } from './src/config/market';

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
    return [
      { source: '/merk/citron/:path*', destination: '/merk/citroen/:path*', permanent: true },
      { source: '/merk/citron', destination: '/merk/citroen', permanent: true },
      { source: '/merk/koda/:path*', destination: '/merk/skoda/:path*', permanent: true },
      { source: '/merk/koda', destination: '/merk/skoda', permanent: true },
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
      ...(MARKET_ID === 'de'
        ? germanSlugPairs().flatMap(({ de, nl }) => [
            { source: `/${nl}`, destination: `/${de}`, permanent: true },
            { source: `/${nl}/:path*`, destination: `/${de}/:path*`, permanent: true },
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
    return germanSlugPairs().flatMap(({ de, nl }) => [
      { source: `/${de}`, destination: `/${nl}` },
      { source: `/${de}/:path*`, destination: `/${nl}/:path*` },
    ]);
  },
  async headers() {
    return [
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
