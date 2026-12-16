import type { ShopProduct } from '@/lib/shopCatalog';
import { categorySlug, slug as marketSlug } from '@/config/market';
import { isConsumerProduct } from '@/lib/focus';
import { generationAllows, splitGeneration } from './generations';
import { formatPrice } from '@/lib/money';
import { KNOWLEDGE_TOPICS, knowledgeFor, type KnowledgeRow, type KnowledgeTopic } from './knowledge';
import {
  CATEGORY_INFO,
  HANDOVER_REASONS,
  LEARNING,
  NO_ONSITE,
  SHOP_FACT_TOPICS,
  addOnsFor,
  handover,
  shopFacts,
  type HandoverReason,
  type ShopFactTopic,
} from './facts';

/*
 * The tools the chat model may call. Each is a small function of its
 * input and the catalogue handed in: no network, no globals, so the check
 * script can run them against fixtures. The model never sees a price, a slug
 * or a fit that did not come out of one of these.
 *
 * Input from the model is untrusted (it may be echoing text the customer typed),
 * so every tool validates it first and an unknown tool name is refused.
 */

export type ChatProduct = Pick<
  ShopProduct,
  | 'slug'
  | 'urlSlug'
  | 'titleNl'
  | 'price'
  | 'inStock'
  | 'audience'
  | 'category'
  | 'keyType'
  | 'buttons'
  | 'makes'
  | 'fitment'
  | 'image'
>;

export interface ToolDeps {
  products(): Promise<ChatProduct[]>;
  /** The owner-confirmed business knowledge (lib/chat/knowledge.ts). Absent means none. */
  knowledge?(): Promise<KnowledgeRow[]>;
}

export interface ProductCard {
  title: string;
  price: string;
  priceEur: number;
  slug: string;
  path: string;
  hasPhoto: boolean;
  /** The product photo as the shop serves it, or null. */
  image: string | null;
  fit: 'fits' | 'check needed';
}

export const CALLBACK_REASONS = ['onsite_job', 'lost_keys', 'order_problem', 'human_requested', 'other'] as const;
export type CallbackReason = (typeof CALLBACK_REASONS)[number];

/** What the model hands over when a colleague should call the customer back. The phone number is never in here: the customer types it into a form. */
export interface LeadDraft {
  reason: CallbackReason;
  brand?: string;
  model?: string;
  year?: string;
  problem: string;
  postcode?: string;
}

export const MAX_RESULTS = 6;

/* ── input handling ───────────────────────────────────────────────────── */

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function str(input: Record<string, unknown>, key: string, max: number): string | undefined | null {
  const v = input[key];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') return null; // wrong type
  return v.trim().slice(0, max);
}

function asObject(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
}

/**
 * The kinds of key a customer may ask for, in the German words the tool
 * definition lists, and how the catalogue marks them (its ids are Dutch).
 */
export const KEY_TYPES: Record<string, (p: ChatProduct) => boolean> = {
  funkschluessel: (p) => p.category === 'afstandsbedieningen' || p.category === 'smart-keys',
  klappschluessel: (p) => p.keyType === 'klapsleutel',
  smart_key: (p) => p.keyType === 'smart key',
  transponderschluessel: (p) => p.category === 'transpondersleutels',
  gehaeuse: (p) => p.category === 'behuizingen',
  platine: (p) => p.category === 'printplaten',
  schluesselbart: (p) => p.category === 'sleutelbaarden',
  notschluessel: (p) => p.category === 'noodsleutels',
};

export interface FindPartsInput {
  make?: string;
  model?: string;
  year?: number;
  keyType?: string;
  buttons?: number;
}

export function parseFindParts(raw: unknown): Parsed<FindPartsInput> {
  const o = asObject(raw);
  if (!o) return { ok: false, error: 'invalid_input' };
  const make = str(o, 'make', 40);
  const model = str(o, 'model', 40);
  const keyType = str(o, 'key_type', 30);
  if ([make, model, keyType].includes(null as never)) return { ok: false, error: 'invalid_input' };
  let year: number | undefined;
  if (o.year !== undefined && o.year !== null && o.year !== '') {
    const y = Number(o.year);
    if (!Number.isInteger(y) || y < 1950 || y > 2100) return { ok: false, error: 'invalid_year' };
    year = y;
  }
  let buttons: number | undefined;
  if (o.buttons !== undefined && o.buttons !== null && o.buttons !== '') {
    const b = Number(o.buttons);
    if (!Number.isInteger(b) || b < 0 || b > 9) return { ok: false, error: 'invalid_buttons' };
    buttons = b;
  }
  return {
    ok: true,
    value: {
      make: make || undefined,
      model: model || undefined,
      year,
      // A word that is not on the list does not narrow the search; it never empties it.
      keyType: keyType && Object.hasOwn(KEY_TYPES, keyType) ? keyType : undefined,
      buttons,
    },
  };
}

const SLUG = /^[a-z0-9][a-z0-9._-]{0,149}$/i;

export function parseSlug(raw: unknown): Parsed<string> {
  const o = asObject(raw);
  const slug = o && typeof o.slug === 'string' ? o.slug.trim() : '';
  return SLUG.test(slug) ? { ok: true, value: slug } : { ok: false, error: 'invalid_slug' };
}

/* ── find_parts ───────────────────────────────────────────────────────── */

const isPublic = (p: ChatProduct) => p.audience === 'public' && p.inStock && p.price != null;

function sameMake(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.length >= 4 && l.length - s.length <= 6 && l.startsWith(s); // "mercedes" / "mercedesbenz", not a sentence that starts with a make
}

/** What customers call a make, where the catalogue writes it differently. */
const MAKE_ALIAS: Record<string, string> = { vw: 'Volkswagen', mercedes: 'Mercedes-Benz', benz: 'Mercedes-Benz', mb: 'Mercedes-Benz', alfa: 'Alfa Romeo', rangerover: 'Land Rover', minicooper: 'Mini' };
const catalogueMake = (make: string) => MAKE_ALIAS[fold(make)] ?? make;

/**
 * The names a model may go by. Customers give the type ("320i", "A 180",
 * "3er"); the catalogue lists the family ("3-serie", "A-Klasse").
 */
export function modelNames(make: string, model: string): string[] {
  const names = [model];
  const mk = fold(make);
  const m = model.trim().toUpperCase();
  if (mk === 'bmw') {
    const series = /^(\d)(?:\d{2}|ER\b|-SERIE|\s?SERIE)/.exec(m);
    if (series) names.push(`${series[1]}-serie`);
    const x = /^([XZ]\d)\b/.exec(m);
    if (x) names.push(x[1]);
  }
  if (sameMake(mk, 'mercedes')) {
    const cls = /^([A-Z]{1,3})[\s-]?\d{2,3}/.exec(m) ?? /^([A-Z]{1,3})[\s-]?(?:KLASSE|CLASS)/.exec(m);
    if (cls) names.push(`${cls[1]}-Klasse`);
  }
  return [...new Set(names)];
}

/**
 * Does the supplier's own list confirm this model and year? "fits" only when it
 * states a first and a last year and the car falls between them; a list entry
 * without years is "unknown", and so is a car without a year. Same rule as
 * lib/fitment.ts in the Dutch shop. The German lib/fitment.ts still confirms an
 * entry without years, which is too much for a sentence the assistant says.
 */
function verdictFor(p: ChatProduct, makeKey: string, model: string, year: number): 'fits' | 'no' | 'unknown' {
  const modelKey = fold(model);
  const listed = p.fitment.filter((f) => fold(f.make) === makeKey && f.model);
  const same = listed.filter((f) => {
    const m = fold(f.model);
    // Prefix, not substring: Mazda "3" must not match a CX-3.
    return m && (modelKey.startsWith(m) || m.startsWith(modelKey));
  });
  const hasFrom = (f: { from: number }) => f.from > 0;
  const hasTo = (f: { to: number }) => Boolean(f.to) && f.to < 9999;
  const yearOk = (f: { from: number; to: number }) => year >= (hasFrom(f) ? f.from : 0) && year <= (hasTo(f) ? f.to : Infinity);
  if (year && same.some((f) => hasFrom(f) && hasTo(f) && yearOk(f))) return 'fits';
  if (same.length && (!year || same.some(yearOk))) return 'unknown';
  return listed.length ? 'no' : 'unknown';
}

/**
 * Is there a reason to believe this part belongs to this model? Either the
 * supplier's list names the model for this make (same prefix rule as
 * verdictFor), or the title does, as a whole word. The make alone is no
 * reason: most of the catalogue lists a make and nothing else. A named
 * generation from other years is a reason against.
 */
function namesModel(p: ChatProduct, makeKey: string, model: string, year: number): boolean {
  const modelKey = fold(model);
  if (!modelKey) return false;
  const word = model.toLowerCase().split(/[^a-z0-9]+/).find(Boolean) ?? '';
  const listed = p.fitment.filter((f) => {
    if (!f.model || !sameMake(fold(f.make), makeKey)) return false;
    const m = fold(f.model);
    return Boolean(m) && (modelKey.startsWith(m) || m.startsWith(modelKey));
  });
  // The title is a summary of the supplier's data: "3-serie E46" there outweighs a bare "3-serie" row in the list.
  if (!generationAllows(p.titleNl, makeKey, model, year)) return false;
  if (listed.length) return listed.some((f) => generationAllows(f.model, makeKey, model, year));
  // Short or numeric names (A3, 500, C1, 3) hit by accident in a title; for those only the list counts.
  if (word.length < 4 || /^\d+$/.test(word)) return false;
  const title = p.titleNl.toLowerCase();
  const makeNamed = p.makes.some((m) => sameMake(fold(m), makeKey)) || p.fitment.some((f) => sameMake(fold(f.make), makeKey));
  return makeNamed && new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`).test(title);
}

/** What a car owner is most likely after comes first. */
const CATEGORY_ORDER = ['transpondersleutels', 'afstandsbedieningen', 'smart-keys', 'behuizingen', 'printplaten', 'sleutelbaarden', 'noodsleutels', 'sleutels-zonder-chip', 'batterijen'];
function categoryRank(p: ChatProduct): number {
  const i = CATEGORY_ORDER.indexOf(p.category ?? '');
  return i === -1 ? CATEGORY_ORDER.length : i;
}

const productPath = (p: ChatProduct) => `/${marketSlug('product')}/${p.urlSlug}`;

function card(p: ChatProduct, fit: ProductCard['fit']): ProductCard {
  return {
    title: p.titleNl,
    price: formatPrice(p.price),
    priceEur: p.price as number,
    slug: p.urlSlug,
    path: productPath(p),
    hasPhoto: Boolean(p.image),
    image: p.image ?? null,
    fit,
  };
}

export interface FindPartsResult {
  status: 'ok' | 'no_result' | 'need_more_info';
  car?: { make: string; model: string; year: number };
  count: number;
  products: ProductCard[];
  note: string;
}

const FIT_NOTE =
  '"fits" heißt: Die Lieferantenliste nennt diese Marke, dieses Modell und dieses Baujahr. "check needed" ist keine Bestätigung: Sagen Sie, dass die Passung noch geprüft werden muss (Foto des Schlüssels per WhatsApp).';

export async function findParts(raw: unknown, deps: ToolDeps): Promise<FindPartsResult> {
  const parsed = parseFindParts(raw);
  if (!parsed.ok) return { status: 'need_more_info', count: 0, products: [], note: parsed.error };
  const input = parsed.value;

  if (!input.make || !input.model) {
    return { status: 'need_more_info', count: 0, products: [], note: 'Fragen Sie nach Marke und Modell (und möglichst Baujahr). Ein Kennzeichen hilft hier nicht.' };
  }
  const car = { make: catalogueMake(input.make), model: input.model, year: input.year ?? 0 };

  // "Golf 7" is the model Golf; without a year, its generation still leaves out the parts of the others.
  const generation = splitGeneration(car.make, car.model);
  const judgeYear = car.year || generation?.midYear || 0;
  const makeKey = fold(car.make);
  const names = modelNames(car.make, generation?.base ?? car.model);
  const wanted = input.keyType ? KEY_TYPES[input.keyType] : null;
  const fits: { rank: number; card: ProductCard }[] = [];
  const check: { rank: number; card: ProductCard }[] = [];

  for (const p of await deps.products()) {
    // Workshop stock (programmer accessories, blank chips, tools) is for sale, but not something to put in front of a car owner.
    if (!isPublic(p) || !isConsumerProduct(p)) continue;
    if (input.buttons !== undefined && p.buttons !== input.buttons) continue;
    if (wanted && !wanted(p)) continue;

    const verdicts = names.map((model) => verdictFor(p, makeKey, model, judgeYear));
    // Only a year the customer gave can confirm a fit, never one derived from the generation.
    if (car.year && verdicts.includes('fits')) fits.push({ rank: categoryRank(p), card: card(p, 'fits') });
    // "Unknown" covers two very different things. The model is named but the years do not settle it: worth showing,
    // with the check. Only the make matches (a Chrysler smart key for a 2006 Panda): not worth showing at all.
    else if (verdicts.some((v) => v !== 'no') && names.some((model) => namesModel(p, makeKey, model, judgeYear))) {
      check.push({ rank: categoryRank(p), card: card(p, 'check needed') });
    }
  }

  const byRank = (a: { rank: number }, b: { rank: number }) => a.rank - b.rank;
  const products = [...fits.sort(byRank), ...check.sort(byRank)].slice(0, MAX_RESULTS).map((x) => x.card);
  if (!products.length) {
    return {
      status: 'no_result',
      car,
      count: 0,
      products: [],
      note: 'Kein Produkt, von dem wir wissen, dass es zu diesem Modell gehört. Schlagen Sie nichts vor und nennen Sie kein anderes Produkt. Sagen Sie, dass Sie es im Shop nicht finden, bitten Sie um ein Foto des jetzigen Schlüssels per WhatsApp (handover), oder bieten Sie einen Rückruf an (request_callback).',
    };
  }
  return { status: 'ok', car, count: products.length, products, note: car.year ? FIT_NOTE : `${FIT_NOTE} Das Baujahr fehlt: Fragen Sie danach, dann lässt sich die Passung anhand der Liste prüfen.` };
}

/* ── product_details ──────────────────────────────────────────────────── */

export interface ProductDetailsResult {
  status: 'ok' | 'not_found' | 'invalid_slug';
  title?: string;
  price?: string;
  priceEur?: number;
  path?: string;
  category?: string | null;
  note?: string;
  includes?: string[];
  notIncluded?: string[];
  mustCut?: boolean | null;
  mustProgram?: boolean | null;
  addOns?: ReturnType<typeof addOnsFor>;
  programmingNote?: string;
  onSite?: string;
  returnNote?: string;
  fitNote?: string;
}

export async function productDetails(raw: unknown, deps: ToolDeps): Promise<ProductDetailsResult> {
  const parsed = parseSlug(raw);
  if (!parsed.ok) return { status: 'invalid_slug' };
  const slug = parsed.value.toLowerCase();
  const p = (await deps.products()).find((x) => x.urlSlug.toLowerCase() === slug || x.slug.toLowerCase() === slug);
  if (!p || !isPublic(p)) return { status: 'not_found' };

  const info = p.category ? CATEGORY_INFO[p.category] : undefined;
  return {
    status: 'ok',
    title: p.titleNl,
    price: formatPrice(p.price),
    priceEur: p.price as number,
    path: productPath(p),
    category: p.category ? categorySlug(p.category) : null,
    note: info?.note,
    includes: info?.includes,
    notIncluded: info?.notIncluded,
    mustCut: info ? info.mustCut : null,
    mustProgram: info ? info.mustProgram : null,
    addOns: addOnsFor(p.category),
    programmingNote: info
      ? info.mustProgram ? LEARNING : undefined
      : 'Für diese Artikelart ist hier nicht hinterlegt, was dabei ist und ob gefräst oder angelernt werden muss. Sagen Sie das und verweisen Sie auf WhatsApp.',
    returnNote: '14 Tage Widerrufsrecht für unbenutzte Ware. Nach Fräsen, Anlernen, Öffnen oder Übertragen gibt es keine Erstattung. Sagen Sie das, bevor der Kunde einen Service wählt.',
    onSite: NO_ONSITE,
    fitNote: 'Dieses Tool sagt nichts darüber, ob das Teil zu einem Auto passt. Dafür find_parts nutzen.',
  };
}

/* ── handover triggers (server side, no model involved) ───────────────── */

/** A whole word or phrase; \b would break on ä, ö, ü, ß and the Turkish letters. */
const says = (list: string) => new RegExp(`(?<![\\p{L}\\d])(?:${list})(?![\\p{L}\\d])`, 'iu');

const TRIGGERS: [HandoverReason, RegExp][] = [
  ['emergency', says(String.raw`autobahn|kind(?:er)? (?:ist|sind|sitzt|sitzen|eingeschlossen|im (?:auto|wagen))|baby|(?:hund|katze|tier) (?:ist|sitzt|eingeschlossen|im (?:auto|wagen))|gefahr|notfall|112|child (?:is|in|locked)|dog (?:is|in|locked)|highway|emergency|danger|otoyol\p{L}*|çocu\p{L}*|bebe\p{L}*|tehlike\p{L}*`)],
  ['human_requested', says(String.raw`menschen?|mitarbeiter(?:in)?|echten? person|jemand(?:em|en)? (?:sprechen|reden|telefonieren)|(?:kann|könnte|soll) (?:mich|mir) (?:bitte )?jemand (?:anrufen|zurückrufen)|zurückrufen|rückruf|rufen sie mich|human|real person|call me(?: back)?|insan\p{L}*|biriyle`)],
  ['complaint', says(String.raw`beschwerden?|beschweren|reklamation|reklamieren|betrug|betrüger|abzocker?|abgezockt|wütend|verärgert|unverschämt|anwalt|scam\p{L}*|complaint|şikayet\p{L}*|dolandırıcı\p{L}*`)],
  ['order_problem', says(String.raw`wo (?:ist|bleibt) (?:mein|meine) (?:bestellung|paket|sendung|lieferung|ware)|(?:bestellung|paket|sendung|lieferung) (?:ist |wurde |noch |immer )*(?:nicht|kaputt|beschädigt|verloren|falsch)|bestellnummer|(?:falschen?|falsches) (?:artikel|schlüssel|teil|gehäuse) (?:erhalten|bekommen|geliefert)|bestellung (?:stornieren|ändern)|where is my (?:order|parcel|package)|siparişim\p{L}*`)],
  ['lost_keys', says(String.raw`\p{L}*schlüssel (?:[\p{L}\d-]+ ){0,6}?(?:verloren|weg|gestohlen|geklaut|verlegt)|(?:verloren|gestohlen)(?:e|er|en|em) \p{L}*schlüssel|\p{L}*schlüsselverlust|lost (?:\p{L}+ ){0,3}?keys?|(?:all )?(?:my )?keys? (?:is |are )?(?:lost|stolen)|anahtar\p{L}* (?:\p{L}+ )?(?:kayıp|kaybettim|kayboldu|çalındı)`)],
  ['onsite_job', says(String.raw`ausgesperrt|locked out|(?:auto|wagen|tür) (?:(?!nicht)\p{L}+ ){0,2}?(?:aufmachen|aufschließen|öffnen|aufbrechen)|autoöffnung|schlüssel (?:\p{L}+ ){0,2}?(?:im (?:auto|wagen|kofferraum)|eingeschlossen|eingesperrt)|vor ort|monteur\p{L}*|techniker\p{L}*|zu mir (?:nach hause )?kommen|kommen sie (?:auch )?(?:zu mir|nach)|hausbesuch|schlüsselnotdienst`)],
];

/** Which handover the customer's own words call for, or null. Pure; used to show the contact card even if the model forgets. */
export function handoverReasonFor(text: string): HandoverReason | null {
  for (const [reason, re] of TRIGGERS) if (re.test(text)) return reason;
  return null;
}

/* ── request_callback ─────────────────────────────────────────────────── */

/**
 * The model's summary of who should be called back and why. Everything is
 * capped and plain text; the phone number is deliberately not a field, so it
 * never passes through the model.
 */
export function parseCallback(raw: unknown): Parsed<LeadDraft> {
  const o = asObject(raw);
  if (!o) return { ok: false, error: 'invalid_input' };
  const reason = (CALLBACK_REASONS as readonly string[]).includes(o.reason as string) ? (o.reason as CallbackReason) : 'other';
  const brand = str(o, 'make', 40);
  const model = str(o, 'model', 40);
  const problem = str(o, 'problem', 120);
  const postcode = str(o, 'postcode', 8);
  if ([brand, model, problem, postcode].includes(null as never)) return { ok: false, error: 'invalid_input' };
  if (!problem) return { ok: false, error: 'problem_required' };
  let year: string | undefined;
  if (o.year !== undefined && o.year !== null && o.year !== '') {
    const y = Number(o.year);
    if (!Number.isInteger(y) || y < 1950 || y > 2100) return { ok: false, error: 'invalid_year' };
    year = String(y);
  }
  return {
    ok: true,
    value: {
      reason,
      brand: brand || undefined,
      model: model || undefined,
      year,
      problem,
      postcode: postcode && /^\d{5}$/.test(postcode) ? postcode : undefined,
    },
  };
}

/* ── dispatch ─────────────────────────────────────────────────────────── */

export const TOOL_NAMES = ['find_parts', 'product_details', 'shop_facts', 'handover', 'request_callback', 'business_facts'] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export interface ToolOutcome {
  /** JSON-serialisable result for the model. */
  result: unknown;
  isError: boolean;
  /** Products to show the customer as links. */
  cards?: ProductCard[];
  handoverReason?: HandoverReason;
  /** The car find_parts worked with, kept for the conversation record. */
  car?: { make: string; model: string; year: number };
  /** Show the customer the call-me-back form, filled with this. */
  lead?: LeadDraft;
}

export async function runTool(name: string, raw: unknown, deps: ToolDeps): Promise<ToolOutcome> {
  switch (name) {
    case 'find_parts': {
      const r = await findParts(raw, deps);
      return { result: r, isError: false, cards: r.products, car: r.car };
    }
    case 'business_facts': {
      const o = asObject(raw);
      const topic = o && typeof o.topic === 'string' ? o.topic : '';
      if (!(KNOWLEDGE_TOPICS as readonly string[]).includes(topic)) {
        return { result: { status: 'invalid_topic', topics: KNOWLEDGE_TOPICS }, isError: true };
      }
      // A database that is down reads as "nothing confirmed": the agent says it is not sure, it does not guess.
      const rows = (await deps.knowledge?.().catch(() => [])) ?? [];
      return { result: knowledgeFor(rows, topic as KnowledgeTopic), isError: false };
    }
    case 'request_callback': {
      const parsed = parseCallback(raw);
      if (!parsed.ok) {
        return { result: { status: parsed.error, note: 'Geben Sie in "problem" kurz an, wobei der Kunde Hilfe möchte.' }, isError: true };
      }
      return {
        result: {
          status: 'form_shown',
          note: 'Der Kunde sieht jetzt ein kurzes Formular für Name und Telefonnummer. Fragen Sie NICHT im Chat nach der Nummer. Sagen Sie in einem Satz, dass sich ein Kollege meldet, sobald das Formular abgeschickt ist. Nennen Sie keine Frist und keinen Preis.',
        },
        isError: false,
        lead: parsed.value,
      };
    }
    case 'product_details': {
      const r = await productDetails(raw, deps);
      return { result: r, isError: r.status !== 'ok' && r.status !== 'not_found' };
    }
    case 'shop_facts': {
      const o = asObject(raw);
      const topic = o && typeof o.topic === 'string' ? o.topic : undefined;
      if (topic !== undefined && !(SHOP_FACT_TOPICS as readonly string[]).includes(topic)) {
        return { result: { status: 'invalid_topic', topics: SHOP_FACT_TOPICS }, isError: true };
      }
      return { result: shopFacts(topic as ShopFactTopic | undefined), isError: false };
    }
    case 'handover': {
      const o = asObject(raw);
      const reason = o && typeof o.reason === 'string' ? o.reason : 'unknown_topic';
      const safe = (HANDOVER_REASONS as readonly string[]).includes(reason) ? (reason as HandoverReason) : 'unknown_topic';
      return { result: handover(safe), isError: false, handoverReason: safe };
    }
    default:
      return { result: { status: 'unknown_tool' }, isError: true };
  }
}

/** Tool definitions for the Messages API. Descriptions say when, not how: the prompt carries the rules. */
export const TOOL_DEFS = [
  {
    name: 'find_parts',
    description:
      'Sucht im Webshop lieferbare Teile (Schlüssel, Gehäuse, Platinen) für ein Auto. Marke und Modell sind nötig, das Baujahr möglichst auch: Ohne Baujahr lässt sich keine Passung bestätigen. Optional Schlüsselart und Anzahl der Tasten. Ein Kennzeichen kann nicht abgefragt werden. Liefert höchstens 6 Produkte mit Preis, Link und Passung ("fits" oder "check needed").',
    input_schema: {
      type: 'object',
      properties: {
        make: { type: 'string', description: 'Marke, z. B. "Volkswagen"' },
        model: { type: 'string', description: 'Modell, z. B. "Golf" oder "Golf 7"' },
        year: { type: 'integer', description: 'Baujahr, z. B. 2016. Nur angeben, wenn der Kunde es genannt hat.' },
        key_type: { type: 'string', enum: Object.keys(KEY_TYPES), description: 'Schlüsselart, nur wenn der Kunde eine nennt' },
        buttons: { type: 'integer', description: 'Anzahl der Tasten auf dem Schlüssel' },
      },
      required: ['make', 'model'],
      additionalProperties: false,
    },
  },
  {
    name: 'product_details',
    description:
      'Details zu einem Produkt über den slug aus find_parts: was dabei ist, was nicht, ob es gefräst oder angelernt werden muss, und welche Services (mit Preis) dazu möglich sind.',
    input_schema: {
      type: 'object',
      properties: { slug: { type: 'string', description: 'Der slug aus einem find_parts-Ergebnis' } },
      required: ['slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'shop_facts',
    description:
      'Feste Fakten zum Webshop: Versand (Gebiet, Kosten, Lieferzeit), Bestellstand, Widerruf, Zahlungsarten, Fräsen, Übertragen der Elektronik, Reparatur per Post, Anlernen, verlorene Schlüssel, Garantie, Unterlagen, Firmenangaben. Ohne topic kommt alles.',
    input_schema: {
      type: 'object',
      properties: { topic: { type: 'string', enum: [...SHOP_FACT_TOPICS] } },
      additionalProperties: false,
    },
  },
  {
    name: 'handover',
    description:
      'Zeigt dem Kunden WhatsApp und Telefon eines Kollegen. Nutzen bei: ausgesperrt oder Wunsch nach Hilfe vor Ort, alle Schlüssel verloren, Problem mit einer Bestellung, Beschwerde, Wunsch nach einem Menschen, Notfall, oder jedem Thema, zu dem Sie keine Antwort aus einem Tool haben.',
    input_schema: {
      type: 'object',
      properties: { reason: { type: 'string', enum: [...HANDOVER_REASONS] } },
      required: ['reason'],
      additionalProperties: false,
    },
  },
  {
    name: 'request_callback',
    description:
      'Zeigt dem Kunden ein kurzes Formular (Name, Telefonnummer, Postleitzahl), damit ein Kollege zurückruft. Nutzen bei verlorenen Schlüsseln, einem Problem mit einer Bestellung, einem schwierigen Fall oder einem Kunden, der einen Menschen sprechen möchte. Geben Sie mit, was Sie über das Auto und das Anliegen schon wissen. Die Telefonnummer trägt der Kunde selbst in das Formular ein.',
    input_schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', enum: [...CALLBACK_REASONS] },
        problem: { type: 'string', description: 'Kurz: wobei der Kunde Hilfe möchte, z. B. "alle Schlüssel verloren" oder "Ersatzschlüssel"' },
        make: { type: 'string', description: 'Marke des Autos' },
        model: { type: 'string', description: 'Modell des Autos' },
        year: { type: 'integer', description: 'Baujahr' },
        postcode: { type: 'string', description: 'Postleitzahl (5 Ziffern), wenn der Kunde sie genannt hat' },
      },
      required: ['reason', 'problem'],
      additionalProperties: false,
    },
  },
  {
    name: 'business_facts',
    description:
      'Vom Inhaber bestätigte Fakten und Regeln, die nicht in shop_facts stehen: Sonderfälle zu Preisen, Dauer, Zahlung, Garantie, Erreichbarkeit, Unterlagen, Stornieren, Rabatt, Schlüsselarten. Nutzen, bevor Sie sagen, dass Sie etwas nicht wissen. Liefert die Fakten, die Sie nennen dürfen, und die Fragen, die Sie NICHT beantworten dürfen.',
    input_schema: {
      type: 'object',
      properties: { topic: { type: 'string', enum: [...KNOWLEDGE_TOPICS] } },
      required: ['topic'],
      additionalProperties: false,
    },
  },
];
