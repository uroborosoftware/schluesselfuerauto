/**
 * Everything that differs between the markets this codebase serves.
 *
 * One repo, one catalogue, one deployment per market: the Dutch shop builds
 * with NEXT_PUBLIC_MARKET unset, the German one at schluesselfuerauto.de
 * builds with NEXT_PUBLIC_MARKET=de. Anything that is the same in both markets
 * does not belong here — this file exists so that a German build never has to
 * fork a module.
 *
 * The Dutch values below are the ones the shop already ships with; changing
 * them changes the live Dutch shop, so they are copied here verbatim rather
 * than "tidied".
 */

export type MarketId = 'nl' | 'de';

/** Read once at build time. Anything other than 'de' is the Dutch shop. */
export const MARKET_ID: MarketId = process.env.NEXT_PUBLIC_MARKET === 'de' ? 'de' : 'nl';

/**
 * The rate a German order carries once the seller is registered for OSS.
 *
 * Not used yet, and that is deliberate: under the EU-wide €10,000 distance-
 * selling threshold a Dutch seller charges *Dutch* VAT on German consumer
 * orders. Past the threshold, register for OSS and set `de.vatRate` to this.
 * It is one line by design — `vat_rate` is stored per order (migration 0081)
 * so historic orders keep the rate they were actually charged.
 */
export const DE_VAT_RATE = 0.19;

export interface Market {
  id: MarketId;
  /** <html lang>. */
  htmlLang: string;
  /** Open Graph locale. */
  ogLocale: string;
  /** schema.org inLanguage. */
  inLanguage: string;
  /** schema.org areaServed. */
  areaServed: { name: string; identifier: string };

  /**
   * What the shop calls itself to customers in this market.
   *
   * PLACEHOLDER for Germany. "Schlüssel für Auto" is descriptive, taken from
   * the domain, and nobody has chosen a German brand yet — autoschluessel24.de
   * is already registered to someone else, so the Dutch brand cannot simply be
   * carried over. Decide this before the site is indexed; it is cheap to change
   * now and expensive once it is in people's heads and in Google's.
   */
  brandName: string;
  metaTitleTemplate: string;
  metaTitleDefault: string;
  metaDescription: string;

  vatRate: number;
  shippingCost: number;
  freeShippingFrom: number;
  /** Countries the checkout accepts; the first one is the default. */
  shipCountries: ('NL' | 'BE' | 'DE')[];
  /** Rendered price. German writes the symbol last: "12,34 €". */
  formatPrice: (value: number | null) => string;

  phone: string;
  phoneTel: string;
  whatsapp: string;
  email: string;

  /** Seller identity and the returns address (art. 3:15d BW / §5 DDG). */
  address: { street: string; city: string; region: string; postal: string; country: string };

  /**
   * Hostnames the analytics and Ads tags may fire on.
   *
   * The tag is host-gated so it never fires on a preview deployment or on
   * localhost. That gate listed only the Dutch hostnames, which meant the
   * German build would have shipped with no GA4 and no Ads conversions at
   * all — launching blind into the market we are paying to enter.
   */
  analyticsHosts: string[];
  /** GA4 content_group, so one property can still separate the two markets. */
  contentGroup: string;
  /**
   * Set: every tag (GA4, Ads, Clarity …) comes through this GTM container, loaded only after
   * consent (VG Hannover 2025: loading GTM itself needs consent under § 25 TDDDG). Unset: the
   * hardcoded gtag.js/Clarity setup shared with the Dutch service site.
   */
  gtmId?: string;

  /** Postcode as that country writes it: NL "1404 HT", DE "40210". */
  postcodePattern: RegExp;
  postcodeExample: string;

  /**
   * ServiceOption ids this market cannot physically deliver, filtered out in
   * servicesFor() (src/lib/services.ts). Plain strings rather than the
   * ServiceOption type, so that services.ts can import market.ts without a
   * cycle back the other way.
   */
  unavailableServices: string[];

  /**
   * Sent to Mollie, so every id here must also be switched on in the Mollie
   * profile *and* the domain verified, or the method silently does not appear.
   * See the note in src/lib/payments.ts.
   */
  paymentMethods: { id: string; label: string }[];

  /**
   * Public URL segment per route. The route folders stay Dutch; next.config.ts
   * rewrites the German spellings onto them, so there is one route tree.
   */
  slugs: Record<string, string>;
}

const NL_SLUGS: Record<string, string> = {
  catalogus: 'catalogus',
  merken: 'merken',
  merk: 'merk',
  categorie: 'categorie',
  product: 'product',
  winkelmand: 'winkelmand',
  afrekenen: 'afrekenen',
  bedankt: 'bedankt',
  advies: 'advies',
  contact: 'contact',
  zoeken: 'zoeken',
  account: 'account',
  aanbiedingen: 'aanbiedingen',
  bestellen: 'bestellen',
  betaalmethoden: 'betaalmethoden',
  'over-ons': 'over-ons',
  'veelgestelde-vragen': 'veelgestelde-vragen',
  'verzending-en-retour': 'verzending-en-retour',
  'zakelijk-bestellen': 'zakelijk-bestellen',
  'algemene-voorwaarden': 'algemene-voorwaarden',
  privacybeleid: 'privacybeleid',
  cookiebeleid: 'cookiebeleid',
};

/** German public spellings for the same routes. Keys match NL_SLUGS. */
const DE_SLUGS: Record<string, string> = {
  catalogus: 'katalog',
  merken: 'marken',
  merk: 'marke',
  categorie: 'kategorie',
  product: 'produkt',
  winkelmand: 'warenkorb',
  afrekenen: 'kasse',
  bedankt: 'danke',
  advies: 'ratgeber',
  contact: 'kontakt',
  zoeken: 'suche',
  account: 'konto',
  aanbiedingen: 'angebote',
  bestellen: 'bestellen',
  betaalmethoden: 'zahlungsarten',
  'over-ons': 'ueber-uns',
  'veelgestelde-vragen': 'haeufige-fragen',
  'verzending-en-retour': 'versand-und-rueckgabe',
  herroepen: 'vertrag-widerrufen',
  bestelling: 'bestellung',
  'bestelling-volgen': 'sendungsverfolgung',
  reparatie: 'schluessel-reparatur',
  afmelden: 'abmelden',
  toestemming: 'anmeldung-bestaetigen',
  // Below an order: /bestellung/<id>/<token>/fortsetzen (its own rewrite in next.config.ts).
  hervatten: 'fortsetzen',
  'zakelijk-bestellen': 'geschaeftskunden',
  offerte: 'anfrage',
  // German statutory pages. Not translations of the Dutch ones — different law.
  'algemene-voorwaarden': 'agb',
  privacybeleid: 'datenschutz',
  cookiebeleid: 'cookie-richtlinie',
};

/**
 * German public spelling of every category id (the ids themselves are Dutch and
 * stay the internal key). Covers every category in catalog.json's facets; a
 * category missing here falls back to its id, so a new one is never a 404.
 */
const DE_CATEGORY_SLUGS: Record<string, string> = {
  afstandsbedieningen: 'funkschluessel',
  behuizingen: 'schluesselgehaeuse',
  'smart-keys': 'smart-keys',
  batterijen: 'batterien',
  printplaten: 'platinen',
  transpondersleutels: 'transponderschluessel',
  transponders: 'transponder',
  'sleutels-zonder-chip': 'schluesselrohlinge',
  'universal-remotes': 'universal-fernbedienungen',
  sleutelbaarden: 'schluesselbaerte',
  noodsleutels: 'notschluessel',
  motorsleutels: 'motorradschluessel',
  accessoires: 'zubehoer',
  gereedschap: 'werkzeug',
};

const nl: Market = {
  id: 'nl',
  htmlLang: 'nl',
  ogLocale: 'nl_NL',
  inLanguage: 'nl-NL',
  areaServed: { name: 'Nederland', identifier: 'NL' },

  brandName: 'Autosleutel24',
  metaTitleTemplate: '%s | Autosleutel24 Shop',
  metaTitleDefault: 'Autosleutels, behuizingen en afstandsbedieningen | Autosleutel24 Shop',
  metaDescription:
    'Autosleutels, sleutelbehuizingen, afstandsbedieningen en batterijen voor alle merken. Prijzen incl. btw, verzonden binnen 3–5 werkdagen.',

  vatRate: 0.21,
  shippingCost: 4.99,
  freeShippingFrom: 25.0,
  shipCountries: ['NL', 'BE'],
  formatPrice: (value) => (value == null ? 'op aanvraag' : `€${value.toFixed(2).replace('.', ',')}`),

  phone: '06 11 75 12 31',
  phoneTel: '+31611751231',
  whatsapp: '31611751231',
  email: 'info@autosleutel24.nl',

  address: {
    street: 'Kapelstraat 9c',
    city: 'Bussum',
    region: 'Noord-Holland',
    postal: '1404 HT',
    country: 'NL',
  },

  analyticsHosts: ['www.autosleutel24.nl', 'autosleutel24.nl'],
  contentGroup: 'webshop',

  postcodePattern: /^[1-9]\d{3}\s?[A-Za-z]{2}$/,
  postcodeExample: '1404 HT',
  unavailableServices: [],

  paymentMethods: [
    { id: 'ideal', label: 'iDEAL | Wero' },
    { id: 'applepay', label: 'Apple Pay' },
    { id: 'bancontact', label: 'Bancontact' },
    { id: 'creditcard', label: 'Creditcard' },
    { id: 'paypal', label: 'PayPal' },
  ],

  slugs: NL_SLUGS,
};

const de: Market = {
  id: 'de',
  htmlLang: 'de',
  ogLocale: 'de_DE',
  inLanguage: 'de-DE',
  areaServed: { name: 'Deutschland', identifier: 'DE' },

  brandName: 'Schlüssel für Auto',
  metaTitleTemplate: '%s | Schlüssel für Auto',
  metaTitleDefault: 'Autoschlüssel, Gehäuse und Funkschlüssel | Schlüssel für Auto',
  /*
   * "inkl. MwSt." is accurate even while the rate charged is the Dutch one:
   * PAngV requires a gross price, not a particular jurisdiction's rate.
   */
  metaDescription:
    'Autoschlüssel, Schlüsselgehäuse, Funkschlüssel und Schlüsselbatterien für alle Marken. Preise inkl. MwSt., Versand in 3–5 Werktagen.',

  /*
   * Dutch rate on purpose — see DE_VAT_RATE above. Below the €10,000 EU
   * distance-selling threshold this is the rate the seller owes, and charging
   * 19% before registering for OSS would collect German VAT with no
   * registration to remit it against.
   */
  vatRate: 0.21,
  /*
   * Parcels to Germany cost more than domestic ones, and the free-shipping
   * floor rises with it. Revisit both once a German carrier contract exists —
   * these are a launch position, not a measured one.
   */
  shippingCost: 6.99,
  freeShippingFrom: 49.0,
  shipCountries: ['DE'],
  // German convention: decimal comma, space, symbol last.
  formatPrice: (value) => (value == null ? 'auf Anfrage' : `${value.toFixed(2).replace('.', ',')} €`),

  phone: '+31 6 11 75 12 31',
  phoneTel: '+31611751231',
  whatsapp: '31611751231',
  email: 'info@schluesselfuerauto.de',

  /*
   * Stays the Dutch registered address: CarKey24 has no German establishment,
   * and this is both the §5 DDG seller identity and the returns address. That
   * German customers return to the Netherlands must be stated plainly in the
   * Widerrufsbelehrung — it is not a detail to discover at the returns step.
   */
  address: {
    street: 'Kapelstraat 9c',
    city: 'Bussum',
    region: 'Noord-Holland',
    postal: '1404 HT',
    country: 'NL',
  },

  /*
   * Both registered spellings; schluesselfurauto.de 301s to the primary, but
   * it is listed so a visitor who lands mid-redirect is still measured.
   */
  analyticsHosts: [
    'schluesselfuerauto.de', 'www.schluesselfuerauto.de',
    'schluesselfurauto.de', 'www.schluesselfurauto.de',
  ],
  // Separates German sessions inside the shared GA4 property until Germany
  // gets one of its own.
  contentGroup: 'webshop-de',
  gtmId: 'GTM-WCSPZ8Z4',

  postcodePattern: /^\d{5}$/,
  postcodeExample: '40210',
  /*
   * "Monteur aan huis" is a van from Bussum: the technicians cover Noord- and
   * Zuid-Holland, Utrecht and Gelderland. Selling it to a German address sells
   * a visit that will not happen.
   *
   * It is filtered out rather than left to the postcode check, because that
   * check cannot catch it: inCoreArea() reads the first FOUR digits, so
   * Dusseldorf 40210 -> 4021 lands inside the Betuwe range [4000,4299] and a
   * German buyer would be told a technician comes as a normal booking.
   * Posting services (frezen, elektronica overzetten) travel fine and stay.
   */
  unavailableServices: ['mobile_tech'],

  /*
   * iDEAL and Bancontact are absent on purpose: neither exists for a German
   * buyer. Banktransfer (Vorkasse/Überweisung) replaces them as the familiar
   * non-card option.
   *
   * Klarna / Rechnung is NOT here, and that is a known revenue gap rather than
   * an oversight. Mollie's Klarna methods need order lines and an authorise-
   * then-capture flow this shop does not run — the same reason already
   * recorded in payments.ts. Invoice and BNPL are roughly a third of German
   * e-commerce, so closing this is the highest-value follow-up after launch,
   * and it is its own piece of work.
   */
  paymentMethods: [
    { id: 'paypal', label: 'PayPal' },
    { id: 'creditcard', label: 'Kreditkarte' },
    { id: 'banktransfer', label: 'Überweisung' },
    { id: 'applepay', label: 'Apple Pay' },
  ],

  slugs: DE_SLUGS,
};

export const MARKETS: Record<MarketId, Market> = { nl, de };

/** The market this build serves. */
export const MARKET: Market = MARKETS[MARKET_ID];

/** Public URL segment for a route key, in the active market. */
export function slug(key: string): string {
  return MARKET.slugs[key] ?? key;
}

/** Public spelling of a category id in a market (the id itself outside Germany). */
export function categorySlug(cat: string, id: MarketId = MARKET_ID): string {
  return id === 'de' ? (DE_CATEGORY_SLUGS[cat] ?? cat) : cat;
}

/** Path of a category page in the active market: /kategorie/funkschluessel, /categorie/afstandsbedieningen. */
export function categoryPath(cat: string): string {
  return `/${slug('categorie')}/${categorySlug(cat)}`;
}

/** German category slug → category id, for the rewrite and redirect tables in next.config.ts. */
export function germanCategoryPairs(): { de: string; nl: string }[] {
  return Object.entries(DE_CATEGORY_SLUGS)
    .filter(([id, deSlug]) => deSlug !== id)
    .map(([id, deSlug]) => ({ de: deSlug, nl: id }));
}

/** Every German→Dutch segment pair, for the rewrite table in next.config.ts. */
export function germanSlugPairs(): { de: string; nl: string }[] {
  return Object.entries(DE_SLUGS)
    .filter(([nlKey, deSlug]) => deSlug !== nlKey)
    .map(([nlKey, deSlug]) => ({ de: deSlug, nl: nlKey }));
}

/**
 * Where each market's shop lives, for hreflang.
 *
 * The Dutch shop is served under a path on the parent site; the German one has
 * its own domain. Both are absolute here because an hreflang URL must be.
 */
export const SITE_ORIGINS: Record<MarketId, string> = {
  nl: 'https://www.autosleutel24.nl/webshop',
  de: 'https://schluesselfuerauto.de',
};
