import { formatPrice } from '@/lib/money';

/**
 * Pieces in a pack, read from the title — only where the title states it
 * unambiguously, because a wrong Grundpreis (§ 4 PAngV) is worse than none.
 * shortcut: "Set" without a number and "3+1 Tasten" are skipped on purpose;
 * extend only with a pattern that cannot match a model or article number.
 */
export function packSize(title: string): number | null {
  const bonus = title.match(/\b(\d{1,3})\s*\+\s*(\d{1,3})\s+gratis\b/i);
  if (bonus) return Number(bonus[1]) + Number(bonus[2]);
  const n = title.match(/\b(\d{1,4})\s+Stück\b/i) ?? title.match(/\b(\d{1,2})er[\s-]+(?:Pack|Packung)\b/i);
  const count = n ? Number(n[1]) : 0;
  return count > 1 ? count : null;
}

/** "0,12 € / Stück" or null when the pack size is not readable. */
export function unitPrice(title: string, price: number | null): { size: number; text: string } | null {
  const size = packSize(title);
  if (!size || price == null || price <= 0) return null;
  return { size, text: formatPrice(Math.round((price / size) * 100) / 100) };
}
