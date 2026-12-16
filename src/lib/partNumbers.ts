import type { CatalogProduct } from '@/lib/catalog';

/*
 * The numbers people type into Google, and what we may truthfully say about them.
 *
 * Our parts are aftermarket. The car maker's number is therefore never "our"
 * number: it is only named as the one the part replaces, and never sent as mpn.
 */

/**
 * The original number a key replaces, by our article code.
 *
 * Only where a second, independent listing of that number agrees on make,
 * buttons and frequency (checked 2026-12-16). Numbers that did not agree are
 * left out on purpose: a wrong number sells a key that does not work.
 */
const REPLACES: Record<string, string> = {
  '13R1VV': '1J0959753DA',
  '14R1VV': '1J0959753AH',
  '11R1VV': '1J0959753AG',
  '07R1FO': '5WK49986',
  '11R1FO': 'BK2T-15K601-AA',
  '04R1MZ': 'SKE13E-01',
  '06R1MZ': 'SKE13E-01',
  '08R1HY': 'RKE-4F22',
};

export const replacesNumber = (p: Pick<CatalogProduct, 'articleCode'>): string | null =>
  REPLACES[p.articleCode ?? ''] ?? null;

/** Model numbers as these makers print them. Anything else is not sent as theirs. */
const MAKER_MODEL: Record<string, RegExp> = {
  Xhorse: /^X[A-Z0-9]{5}EN$/,
  Lonsdor: /^LT20-\d{2}$/,
};
/** The supplier's title and text name two different models for these: unknown, so not sent. */
const UNSURE = new Set(['XKHY22EN', 'XKB528EN']);

/** The manufacturer's own part number (Google: mpn), or null when we do not hold one. */
export function makerPartNumber(p: Pick<CatalogProduct, 'manufacturer' | 'articleCode' | 'supplierCode'>): string | null {
  const code = p.supplierCode ?? p.articleCode ?? '';
  return MAKER_MODEL[p.manufacturer ?? '']?.test(code) && !UNSURE.has(code) ? code : null;
}

/** The blade profile (HU66, VA2 / VA6), or null for the supplier's remarks in the same field. */
export const bladeProfile = (p: Pick<CatalogProduct, 'blade'>): string | null =>
  /^[A-Z]{2,3}\d{1,3}[A-Z]{0,2}( \/ [A-Z]{2,3}\d{1,3}[A-Z]{0,2})*$/.test(p.blade ?? '') ? p.blade : null;
