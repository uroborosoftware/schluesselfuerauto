import { NextResponse } from 'next/server';
import { MARKET } from '@/config/market';
import { rateLimit, getClientIp, tooManyRequests } from '@/lib/rateLimit';

/**
 * Postcode + huisnummer → straat + plaats.
 *
 * Checkout asked for four address fields and made the customer type all of
 * them, at the last step, on a phone. Every Dutch shop a customer has used
 * fills the street and the town in from two. Four manual fields where two
 * will do is abandonment at the most expensive possible moment.
 *
 * The source is PDOK's Locatieserver — the Kadaster's own open address
 * register, free and with no API key, so this needed no vendor account and
 * no contract. It is the authoritative BAG data rather than a scrape.
 *
 * Proxied through our own origin rather than called from the browser:
 * the visitor's address never goes to a third party from their own IP, the
 * request carries no referrer from the checkout page, and a future
 * Content-Security-Policy does not have to allowlist another host. (The CSP
 * that was briefly live here broke analytics for hours — see next.config.ts.)
 */

export const dynamic = 'force-dynamic';

const PDOK = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free';

/** 1234AB — the letters are required; "1011" alone matches a whole district. */
const POSTCODE = /^[1-9][0-9]{3}\s*[a-zA-Z]{2}$/;
/** 12, 12A, 12-A, 12 bis. Everything the BAG allows, nothing that looks injected. */
const HOUSENUMBER = /^[0-9]{1,5}[a-zA-Z0-9\s-]{0,10}$/;

export async function POST(request: Request) {
  // The register holds Dutch addresses only: for another market there is nothing to ask and nothing to send.
  if (MARKET.id !== 'nl') return NextResponse.json({ found: false }, { status: 200 });

  // Looking up addresses is cheap for us and interesting to someone
  // harvesting the register, so the same ceiling as every other public route.
  const limit = await rateLimit(`adres:${getClientIp(request)}`, 60, 3600);
  if (!limit.ok) return tooManyRequests(3600);

  const body = await request.json().catch(() => null);
  const postcode = typeof body?.postcode === 'string' ? body.postcode.trim().replace(/\s+/g, '').toUpperCase() : '';
  const housenumber = typeof body?.housenumber === 'string' ? body.housenumber.trim() : '';

  if (!POSTCODE.test(postcode) || !HOUSENUMBER.test(housenumber)) {
    // Not an error the customer should see: they are probably still typing.
    return NextResponse.json({ found: false }, { status: 200 });
  }

  const url = `${PDOK}?${new URLSearchParams({
    q: `${postcode} ${housenumber}`,
    fq: 'type:adres',
    rows: '1',
    fl: 'straatnaam,woonplaatsnaam,postcode,huis_nlt',
  })}`;

  try {
    /* A checkout field must never hang on somebody else's server. Three
       seconds, then the customer types it themselves as they always did. */
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
      headers: { Accept: 'application/json' },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return NextResponse.json({ found: false }, { status: 200 });

    const json = await res.json();
    const doc = json?.response?.docs?.[0];
    /* PDOK answers a near miss with the next address in the street, so the
       postcode it returns is checked against the one that was asked for —
       otherwise a typo quietly fills in somebody else's street. */
    if (!doc?.straatnaam || !doc?.woonplaatsnaam) return NextResponse.json({ found: false }, { status: 200 });
    if (typeof doc.postcode === 'string' && doc.postcode.replace(/\s+/g, '').toUpperCase() !== postcode) {
      return NextResponse.json({ found: false }, { status: 200 });
    }

    /* Note on what this does and does not confirm: a house number that does
       not exist (1404HT 99999) still comes back with Kapelstraat/Bussum,
       because PDOK answers with the street for that postcode. That is the
       right answer for the two fields being filled in — the street and the
       town are correct for the postcode either way — but it is not a check
       that the address exists. The carrier does that. */

    return NextResponse.json({ found: true, street: doc.straatnaam, city: doc.woonplaatsnaam }, { status: 200 });
  } catch {
    /* Timeout, DNS, PDOK down. The form still works — the fields are simply
       not filled in for them. */
    return NextResponse.json({ found: false }, { status: 200 });
  }
}
