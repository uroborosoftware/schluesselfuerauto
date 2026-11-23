import { MARKET_ID } from '@/config/market';
import { nl } from './nl';
import { de } from './de';

/**
 * UI strings for the market this build serves.
 *
 * A build serves exactly one market (NEXT_PUBLIC_MARKET), so there is no
 * locale to thread through components and no provider to mount — t() reads the
 * same constant the rest of the market layer does.
 *
 * No interpolation on purpose: the few strings that need a value next to them
 * (prices, counts) compose it at the call site, where the formatting already
 * lives in MARKET.formatPrice. A template syntax here would be a second way to
 * do the same thing.
 */
const DICTS = { nl, de } as const;

export type StringKey = keyof typeof nl;

export function t(key: StringKey): string {
  return DICTS[MARKET_ID][key];
}
