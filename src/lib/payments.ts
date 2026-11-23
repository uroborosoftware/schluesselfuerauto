import { MARKET } from '@/config/market';

/**
 * The payment methods checkout offers at Mollie — and therefore the only ones
 * the shop may show. The list is per market (src/config/market.ts): a method
 * that converts in one country can be meaningless in the next.
 *
 * Dutch list, unchanged: iDEAL first because it is ~72% of Dutch online
 * payments, and Stripe measured +39% conversion simply from offering it in NL.
 * Since January 2026 the mandatory mark is "iDEAL | Wero" — Mollie handles
 * that automatically everywhere EXCEPT a custom checkout, which is what this
 * shop runs. Apple Pay is second because wallets convert best when surfaced
 * early rather than at the end of the flow.
 *
 * German list: no iDEAL, no Bancontact — neither exists for a German buyer —
 * with PayPal leading and Überweisung as the familiar non-card option.
 *
 * Klarna and Riverty are absent from BOTH lists for the same reason: they need
 * order lines and an authorise-then-capture flow this shop does not run. In
 * the Netherlands that costs little. In Germany, where invoice and BNPL are
 * roughly a third of e-commerce, it is a real revenue gap and the first thing
 * worth fixing after launch.
 *
 * NOTE: each id here is sent to Mollie. The method must also be switched on in
 * the Mollie dashboard and the domain verified, or it simply will not appear.
 * That cannot be done from this repo — and schluesselfuerauto.de is a new
 * domain, so every method has to be verified again for it.
 */
export const PAYMENT_METHODS: { id: string; label: string }[] = MARKET.paymentMethods;
