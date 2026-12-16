import type { Metadata } from 'next';
import { withBase } from '@/lib/base';
import './globals.css';
import Script from 'next/script';
import { ContactClicks } from '@/components/webshop/TrackView';
import ConsentBanner from '@/components/ConsentBanner/ConsentBanner';
import WhatsAppButton from '@/components/WhatsAppButton/WhatsAppButton';
import ChatSlot from '@/components/ChatAgent/ChatSlot';
import AdVisitBeacon from '@/components/Tracking/AdVisitBeacon';
import WebshopNavigation from '@/components/webshop/WebshopNavigation';
import CouponSignup from '@/components/webshop/CouponSignup';
import { couponReady } from '@/lib/couponCode';
import WebshopFooter from '@/components/webshop/WebshopFooter';
import { SITE_CONFIG, SHOP_INDEXABLE, isBtwConfigured } from '@/config/site.config';
import { MARKET } from '@/config/market';
import { IBM_Plex_Sans, IBM_Plex_Serif } from 'next/font/google';

// Downloaded at build time and served from our own domain: embedding fonts.googleapis.com
// sends every visitor's IP to Google without consent (LG München I, 3 O 17493/20).
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex-sans', display: 'swap' });
const plexSerif = IBM_Plex_Serif({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-plex-serif', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.domain),
  title: {
    template: MARKET.metaTitleTemplate,
    default: MARKET.metaTitleDefault,
  },
  description: MARKET.metaDescription,
  openGraph: {
    type: 'website',
    locale: MARKET.ogLocale,
    siteName: `${MARKET.brandName} Shop`,
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  icons: {
    icon: [
      { url: withBase('/favicon.ico'), sizes: 'any' },
      { url: withBase('/icon.png'), type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: withBase('/apple-icon.png'), sizes: '180x180', type: 'image/png' }],
  },
  /*
   * Open to search engines since 22-10-2026. SHOP_INDEXABLE=0 in Vercel plus
   * a redeploy closes it again; this line and robots.ts both read it. Workshop stock stays noindex either way
   * (src/lib/focus.ts).
   */
  // Google Merchant Center: online store claim (22-10-2026).
  // The claim belongs to the Dutch Merchant Center account; the German domain verifies via DNS.
  ...(MARKET.id === 'nl' ? { verification: { google: '9pB-P7HYgyVPFmvO7frcVHpa9y7Lv4lYy5zvjbiXXaU' } } : {}),
  robots: SHOP_INDEXABLE
    ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' } }
    : { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const storeSchema = {
  '@context': 'https://schema.org',
  '@type': 'OnlineStore',
  '@id': `${SITE_CONFIG.domain}/#store`,
  name: `${MARKET.brandName} Shop`,
  // The seller of record in both markets; the shop trades under a market brand name.
  legalName: SITE_CONFIG.fullName,
  /*
   * The Dutch chamber-of-commerce number, in both markets: CarKey24 has no
   * German establishment and therefore no HRB number. propertyID says which
   * register it is, so a German reader is not left to guess.
   */
  identifier: { '@type': 'PropertyValue', propertyID: 'KvK', value: SITE_CONFIG.kvk },
  // One stock, shipped nationwide: no city pages, the whole country is the area.
  areaServed: { '@type': 'Country', name: MARKET.areaServed.name, identifier: MARKET.areaServed.identifier },
  url: SITE_CONFIG.domain,
  email: SITE_CONFIG.email,
  telephone: SITE_CONFIG.phoneTel,
  /*
   * Only a real number is ever emitted. SITE_CONFIG.btw is empty until
   * CarKey24's own number is known, and the shape check keeps a half-filled
   * placeholder out of structured data as well as off invoices.
   */
  ...(isBtwConfigured() ? { vatID: SITE_CONFIG.btw } : {}),
  /*
   * The registered Dutch address, unchanged for Germany. It is the §5 DDG
   * seller identity and the returns address; inventing a German one would be
   * false and would also break NAP consistency with the Google profile.
   */
  address: {
    '@type': 'PostalAddress',
    streetAddress: SITE_CONFIG.address.street,
    postalCode: SITE_CONFIG.address.postal,
    addressLocality: SITE_CONFIG.address.city,
    addressCountry: SITE_CONFIG.address.country,
  },
  /* Same desk, answering in the language of the market this build serves. */
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: SITE_CONFIG.email,
    telephone: SITE_CONFIG.phoneTel,
    availableLanguage: [MARKET.htmlLang],
    areaServed: MARKET.areaServed.identifier,
  },
  inLanguage: MARKET.inLanguage,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={MARKET.htmlLang} className={`${plexSans.variable} ${plexSerif.variable}`}>
      <head>
        <meta name="theme-color" content="#0d2137" />
        <script
          id="schema-store"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(storeSchema) }}
        />
      </head>
      <body>
        {/* Consent Mode v2 defaults: nothing is stored until the visitor accepts. */}
        <Script id="consent-defaults">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('consent','default',{
              ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied',
              analytics_storage:'denied', functionality_storage:'granted',
              security_storage:'granted', personalization_storage:'denied',
              wait_for_update: 500
            });
            gtag('set','ads_data_redaction', true);
          `}
        </Script>
        {/*
          GA4 straight through gtag.js, into the same property as the service site (G-C4WR7TYCTV): one
          journey from ad or search through service page and shop to payment. Only on the real domain —
          the Vercel demo and localhost never count as visitors. Consent Mode above decides what is stored.

          The Ads conversion ID (AW-18511036958) rides the same gtag.js load — one script, two
          `config` calls, per Google's own multi-product setup.
        */}
        {/* With a GTM container (MARKET.gtmId) every tag comes from there, after consent — see loadGtm in lib/consent.ts. */}
        {!MARKET.gtmId && <Script id="ga4">
          {`
            if (${JSON.stringify(MARKET.analyticsHosts)}.indexOf(location.hostname) !== -1) {
              var g = document.createElement('script'); g.async = true;
              g.src = 'https://www.googletagmanager.com/gtag/js?id=G-C4WR7TYCTV';
              document.head.appendChild(g);
              gtag('js', new Date());
              gtag('config', 'G-C4WR7TYCTV', { content_group: '${MARKET.contentGroup}' });
              gtag('config', 'AW-18511036958');
            }
          `}
        </Script>}
        <WebshopNavigation />
        <main className="webshop-main">{children}</main>
        {couponReady() && <CouponSignup band />}
        <WebshopFooter />
        <WhatsAppButton />
        <ChatSlot />
        <AdVisitBeacon />
        <ConsentBanner />
        <ContactClicks />
      </body>
    </html>
  );
}
