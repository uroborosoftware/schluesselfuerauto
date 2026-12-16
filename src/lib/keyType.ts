import type { CatalogProduct } from '@/lib/catalog';
import { KEY_FORM } from '@/content/keyForms';
import { t } from '@/i18n';
import { MARKET } from '@/config/market';
import { byDemand } from '@/lib/modelDemand';

/*
 * What kind of key an article is, in the words people search for:
 * "klapsleutel audi", "smart key golf", "sleutelbehuizing mazda".
 *
 * Only what the supplier's data says. A-Key marks a flip key as
 * "Klappschlüssel" in some titles and not in others, so "Klapsleutel" appears
 * only where it is written down; calling every remote a flip key would put a
 * false word in the title of a product someone then returns.
 */

type Raw = Pick<CatalogProduct, 'category' | 'titleNl' | 'title' | 'excerpt' | 'slug'>;

/** The form read from the photo (src/content/keyForms.ts), when it has been. */
export const keyForm = (p: Pick<CatalogProduct, 'slug'>) => KEY_FORM[p.slug];

const text = (p: Raw) => `${p.titleNl} ${p.title ?? ''} ${p.excerpt ?? ''}`;
const isFlip = (p: Raw) => /klapp?(schl|sleutel)|flip/i.test(text(p)) && !/stift|körner/i.test(text(p));
const isSmart = (p: Raw) => /keyless|smart ?key|proximity|kessy/i.test(text(p));

/**
 * The kind of article, as a STABLE ID — never a display string.
 *
 * It used to return Dutch words, and keyTypeFacet() below read them back with
 * startsWith('Klapsleutel'). Translating those words would have silently
 * broken every catalogue filter, because facet values travel in URLs and saved
 * filters. The id is the language-free thing both can agree on; keyKindLabel()
 * is what a customer reads.
 */
export type KeyKind =
  | 'flipRemote' | 'flipKeyless' | 'smartKey' | 'remoteKey'
  | 'flipShell' | 'smartShell' | 'shell'
  | 'pcb' | 'transponderKey' | 'emergencyKey' | 'noChipKey';

export function keyKind(p: Raw): KeyKind | null {
  const form = keyForm(p);
  if (form && (p.category === 'smart-keys' || p.category === 'afstandsbedieningen')) {
    // A flip key that A-Key also calls KeylessGo (VW Kessy) is still a flip key in the hand.
    if (form === 'klap') return isSmart(p) ? 'flipKeyless' : 'flipRemote';
    if (form === 'smart') return 'smartKey';
    return 'remoteKey';
  }
  if (form && p.category === 'behuizingen') {
    if (form === 'klap') return 'flipShell';
    if (form === 'smart') return 'smartShell';
    return 'shell';
  }
  switch (p.category) {
    case 'smart-keys': return 'smartKey';
    case 'afstandsbedieningen': return isFlip(p) ? 'flipRemote' : isSmart(p) ? 'smartKey' : 'remoteKey';
    case 'behuizingen': return isFlip(p) ? 'flipShell' : isSmart(p) ? 'smartShell' : 'shell';
    case 'printplaten': return 'pcb';
    case 'transpondersleutels': return 'transponderKey';
    case 'noodsleutels': return 'emergencyKey';
    case 'sleutels-zonder-chip': return 'noChipKey';
    default: return null;
  }
}

/** What a customer reads for that kind, in this build's market. */
export const keyKindLabel = (k: KeyKind): string => t(('kind.' + k) as Parameters<typeof t>[0]);

export function keyTypeFacet(p: Raw): string | null {
  const kind = keyKind(p);
  if (!kind) return null;
  /*
   * A shell is never "a klapsleutel": someone filtering for a key wants a
   * whole one. The returned values stay the Dutch filter keys on purpose —
   * they appear in URLs and saved filters, so they must not change when the
   * display language does.
   */
  if (p.category === 'behuizingen') {
    return kind === 'flipShell' ? 'klapsleutel behuizing'
      : kind === 'smartShell' ? 'smart key behuizing'
      : 'behuizing';
  }
  if (kind === 'flipRemote' || kind === 'flipKeyless') return 'klapsleutel';
  if (kind === 'smartKey') return 'smart key';
  if (p.category === 'afstandsbedieningen' || p.category === 'smart-keys') return 'met afstandsbediening';
  return null;
}

/** "Elektronica meegeleverd": ja for a working key or board, nee for a shell or blank. */
export function electronicsFacet(p: Pick<CatalogProduct, 'category'>): 'ja' | 'nee' | null {
  if (['afstandsbedieningen', 'smart-keys', 'printplaten', 'transpondersleutels'].includes(p.category ?? '')) return 'ja';
  if (['behuizingen', 'sleutelbaarden', 'noodsleutels', 'sleutels-zonder-chip'].includes(p.category ?? '')) return 'nee';
  return null;
}

/**
 * The customer-facing title: kind, then "geschikt voor" make and models (the
 * wording that is both what people search and what trademark law allows for
 * a compatible part), then buttons, frequency and chip, the article code last.
 * Returns null where the supplier's title is already the better one: sets,
 * universals, articles with no make.
 */
/*
 * After a brand ("Xhorse ..."), Dutch runs the kind on in lower case —
 * "Xhorse autosleutel". German does not: every noun keeps its capital, so
 * "Xhorse autoschlüssel" is simply misspelt. Capitalisation is a property of
 * the language, not of the sentence position.
 */
const midSentenceKind = (kind: string): string =>
  MARKET.id === 'de' ? kind : kind.charAt(0).toLowerCase() + kind.slice(1);

export function customerTitle(p: CatalogProduct): string | null {
  const kind = keyKind(p);
  if (!kind || !p.makes.length) return null;
  if (/set van|stuks|universe|lege behuizing|\bgratis\b/i.test(p.titleNl)) return null;

  const make = p.makes[0]!;
  const models = [...new Set(
    byDemand(p.fitment.filter((f) => f.make === make && f.model))
      .map((f) => f.model.replace(/\s*\(.*?\)\s*/g, ' ').trim())
  )].filter((m) => m && !/^(produkt|alle|diverse|modelle?)$/i.test(m)); // supplier filler, not a model
  const modelText = models.length ? ` ${models.slice(0, 4).join(', ')}${models.length > 4 ? ` ${t('title.others')}` : ''}` : '';
  const otherMakes = p.makes.slice(1, 2);
  const forText = `${make}${modelText}${otherMakes.length ? ` ${t('title.and')} ${otherMakes.join(', ')}` : ''}`;

  // A tool brand in front ("Xhorse", "Lonsdor") is part of what people search for.
  const brand = p.manufacturer && p.titleNl.toLowerCase().startsWith(p.manufacturer.toLowerCase()) ? `${p.manufacturer} ` : '';
  // The code the old title showed, which is what the office and the order list use.
  const code = p.titleNl.match(/\(([^()]+)\)\s*$/)?.[1] ?? p.articleCode ?? null;
  const kindText = keyKindLabel(kind);
  const chipId = p.chip?.match(/\bID\s?\d{2}[A-Z]?\b/i)?.[0]?.replace(/\s/, '').toUpperCase();

  const parts = [
    `${brand}${brand ? midSentenceKind(kindText) : kindText} ${t('title.fitsFor')} ${forText}`,
    p.buttons ? `${p.buttons} ${p.buttons === 1 ? t('title.button') : t('title.buttons')}` : null,
    p.frequency,
    chipId,
  ].filter(Boolean);
  return `${parts.join(' – ')}${code ? ` (${code})` : ''}`;
}
