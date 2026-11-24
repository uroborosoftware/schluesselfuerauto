import { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_CONFIG, SHOP_INDEXABLE, isIndexableHost } from '@/config/site.config';
import { slug } from '@/config/market';

/*
 * Served at /webshop/robots.txt. Crawlers on www.autosleutel24.nl read the
 * main site's /robots.txt instead, so that file must list this sitemap too;
 * this one matters when the shop runs on its own domain.
 *
 * SHOP_INDEXABLE=0 closes the site to crawlers. When open: everything a
 * customer reads, nothing that is a basket, an account or an API.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!SHOP_INDEXABLE || !isIndexableHost((await headers()).get('host'))) {
    return { rules: [{ userAgent: '*', disallow: '/' }], sitemap: `${SITE_CONFIG.domain}/sitemap.xml` };
  }
  // Slug keys, not literals — the German build disallows /warenkorb, not /winkelmand.
  const privatePaths = [
    '/api/', '/review/',
    ...['winkelmand', 'afrekenen', 'bedankt', 'account', 'zoeken'].map((k) => `/${slug(k)}`),
  ];
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: privatePaths },
      // Named so the AI crawlers that only obey their own block are let in explicitly.
      {
        userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Bingbot'],
        allow: '/',
        disallow: privatePaths,
      },
    ],
    sitemap: `${SITE_CONFIG.domain}/sitemap.xml`,
  };
}
