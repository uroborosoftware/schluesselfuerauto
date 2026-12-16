/**
 * German product copy: the counterpart of descriptionHtml / directAnswer /
 * metaDescription in product-copy.mjs, for the German build.
 *
 * Not a translation of the Dutch output. A-Key is a German supplier, so their
 * own lines are used as written (filtered the same way); only our framing
 * sentences are German originals. Two facts differ from the Dutch copy and
 * are respected here: no technician drives out in Germany, and there is no
 * licence-plate check — the customer compares with their own key.
 */

import {
  isFitmentLine,
  comesWithoutChip,
  isEmptyShell,
  tidyFrequency,
  tidyChip,
  buttonCount,
  NOISE,
  escape,
} from './product-copy.mjs';

/** Singular noun per category; German nouns keep their capital mid-sentence. */
export const CATEGORY_NOUN_DE = {
  afstandsbedieningen: 'Funkschlüssel',
  'smart-keys': 'Smart Key',
  transpondersleutels: 'Transponderschlüssel',
  'sleutels-zonder-chip': 'Autoschlüssel ohne Wegfahrsperre',
  noodsleutels: 'Notschlüssel',
  'universal-remotes': 'Universal-Funkschlüssel',
  motorsleutels: 'Motorradschlüssel',
  behuizingen: 'Schlüsselgehäuse',
  printplaten: 'Platine',
  transponders: 'Transponder',
  sleutelbaarden: 'Schlüsselbart',
  batterijen: 'Batterie',
  programmeerapparatuur: 'Programmiergerät',
  sleutelmachines: 'Schlüsselfräsmaschine',
  'frezen-en-tasters': 'Fräser',
  gereedschap: 'Werkzeug',
  accessoires: 'Zubehör',
  woningsleutels: 'Schlüssel',
  sloten: 'Schloss',
  diensten: 'Service',
};

const LEAD_DE = {
  afstandsbedieningen: 'Kompletter Funkschlüssel: Gehäuse, Elektronik und Schlüsselbart in einem. Er wird an Ihrem Fahrzeug angelernt.',
  'smart-keys': 'Smart Key für schlüsselloses Öffnen und Starten – der Schlüssel bleibt in der Tasche. Er wird an Ihrem Fahrzeug angelernt.',
  transpondersleutels: 'Schlüssel mit Transponder im Kopf, ohne Fernbedienung. Der Chip wird an Ihrem Fahrzeug angelernt.',
  'sleutels-zonder-chip': 'Mechanischer Autoschlüssel für Fahrzeuge ohne Wegfahrsperre. Nur fräsen, kein Anlernen.',
  noodsleutels: 'Notschlüssel: der mechanische Bart aus dem Smart Key. Er öffnet die Tür – starten lässt sich das Fahrzeug damit nicht.',
  'universal-remotes': 'Universal-Funkschlüssel. Er wird mit einem Programmiergerät für Ihr Fahrzeug angelegt und danach angelernt.',
  behuizingen: 'Nur das Gehäuse: Sie setzen Ihre eigene Elektronik und Ihren Schlüsselbart ein. Das Fahrzeug muss danach nicht neu angelernt werden.',
  printplaten: 'Nur die Platine (PCB) – die Elektronik ohne Gehäuse. Ihr eigenes Gehäuse verwenden Sie weiter.',
  transponders: 'Einzelner Transponder: der Chip, den die Wegfahrsperre Ihres Fahrzeugs erkennt. Er wird angelernt oder von Ihrem jetzigen Schlüssel kopiert.',
  sleutelbaarden: 'Ungefräster Schlüsselbart. Wir fräsen ihn nach Ihrem Schlüsselcode.',
  batterijen: 'Knopfzelle für Autoschlüssel und Funkschlüssel.',
  woningsleutels: 'Ungefräster Schlüssel. Wir fräsen ihn nach Ihrem Original oder nach Code.',
  motorsleutels: 'Schlüssel für Motorrad oder Roller. Wird ungefräst geliefert.',
  sloten: 'Schloss oder Zylinder, geliefert mit den zugehörigen Schlüsseln.',
  programmeerapparatuur: 'Programmiergerät für die Werkstatt: Schlüssel auslesen, kopieren und am Fahrzeug anlernen.',
  sleutelmachines: 'Schlüsselfräsmaschine für die Werkstatt.',
  'frezen-en-tasters': 'Fräser oder Taster für eine Schlüsselfräsmaschine. Prüfen Sie, welches Modell zu Ihrer Maschine passt.',
  gereedschap: 'Werkzeug für Schlüssel- und Schlossfachleute.',
  accessoires: 'Zubehör für Schlüssel, Programmiergeräte und die Werkstatt.',
};

/** Their lines that are shop furniture or sales noise rather than facts about the part. */
const NOISE_DE = /Abverkauf|solange Vorrat|!!!|\bPreis\b|\bEUR\b|€|Versand|Lieferzeit|lieferbar/i;
const SUPPLIER_LINE = /^(A[- ]?KEY|Silca|B[öo]rkey|Errebi|JMA|Keyline|Ilco|Orion|Triax|Futura|Ninja)/i;

/** tidyChip() joins two types with Dutch words ("PCF7945A en 7953A"): the German ones back. */
const chipDe = (value) =>
  tidyChip(value)?.replace(/\ben\b/g, 'und').replace(/\bof\b/g, 'oder').replace(/\bmodel voor\b/g, 'Modell für') ?? null;

/** The shared fitment list says "3-serie" (it makes the URLs of the model pages); in German text that is a "3er". */
const modelDe = (entry) => (entry.make === 'BMW' ? entry.model.replace(/^(\d)-serie\b/, '$1er') : entry.model);

/** "Golf Sportsvan ab 2014", "Prius 2010–2011" */
export const fitmentLabelDe = (entry) => {
  const years =
    entry.from && entry.from > 1950
      ? entry.to && entry.to < 9000
        ? ` ${entry.from}–${entry.to}`
        : ` ab ${entry.from}`
      : '';
  return `${entry.make}${entry.model ? ` ${modelDe(entry)}` : ''}${years}`;
};

export function descriptionHtmlDe(product, classification, { fitment, xrefs, tools }) {
  const { category, makes } = classification;
  const parts = [];

  // North-American frequencies: the costliest wrong order (see product-copy.mjs).
  const freq = tidyFrequency(product.frequency) ?? '';
  if (/\b(315|902)\b/.test(freq) && !/\b(433|434|868)\b/.test(freq)) {
    parts.push(`<p><strong>Achtung: ${escape(freq)} ist eine US-amerikanische Frequenz.</strong> Dieser Schlüssel ist für Fahrzeuge vom nordamerikanischen Markt. Ein in Europa verkauftes Fahrzeug nutzt fast immer 433 oder 868 MHz – vergleichen Sie die Frequenz mit Ihrem jetzigen Schlüssel oder fragen Sie uns.</p>`);
  }

  const lead = isEmptyShell(product)
    ? 'Leerschlüssel ohne Transponderchip. Sie setzen den Chip aus Ihrem jetzigen Schlüssel um – das Fahrzeug muss danach nicht neu angelernt werden.'
    : category === 'afstandsbedieningen' && comesWithoutChip(product)
      ? 'Funkschlüssel mit Gehäuse, Elektronik und Schlüsselbart, ohne Transponderchip. Achtung: Ohne Chip startet das Fahrzeug nicht. Sie setzen den Chip aus Ihrem alten Schlüssel um oder lassen einen neuen anlernen. Er wird an Ihrem Fahrzeug angelernt.'
      : LEAD_DE[category] ?? null;
  if (lead) parts.push(`<p>${escape(lead)}</p>`);

  // The supplier writes German already: their own lines, minus fitment (printed as its own block) and noise.
  const own = (product.description ?? [])
    .map((line) => String(line).trim())
    .filter(
      (line) =>
        line.length > 25 &&
        !isFitmentLine(line) &&
        !NOISE.test(line) &&
        !NOISE_DE.test(line) &&
        !SUPPLIER_LINE.test(line) &&
        !/^Passende[rn]?\s+(Fr[äa]ser|Taster)/i.test(line)
    );
  if (own.length) parts.push(`<p>${own.slice(0, 4).map(escape).join(' ')}</p>`);

  if (!fitment.length && makes.length) {
    parts.push(`<p>Passend für ${escape(makes.join(', '))}. Bitte vergleichen Sie vor der Bestellung mit Ihrem jetzigen Schlüssel oder senden Sie uns ein Foto.</p>`);
  }

  if (xrefs.length) {
    parts.push(`<h4>Auch erhältlich als</h4><ul>${xrefs.map((x) => `<li>${escape(x.brand)} ${escape(x.code)}</li>`).join('')}</ul>`);
  }

  if (tools.cutter || tools.tracer) {
    const line = [tools.cutter ? `Fräser ${tools.cutter}` : null, tools.tracer ? `Taster ${tools.tracer}` : null]
      .filter(Boolean)
      .join(' und ');
    parts.push(`<p>Für die Werkstatt: zu fräsen mit ${escape(line)}.</p>`);
  }

  if (product.boardNumber) {
    parts.push(`<p>Platine in diesem Schlüssel: <strong>${escape(product.boardNumber)}</strong>.</p>`);
  }

  return parts.join('\n');
}

export function directAnswerDe(product, { category, makes }, fitment) {
  const noun = CATEGORY_NOUN_DE[category] ?? 'Artikel';
  const make = makes[0];
  const models = fitment.filter((f) => f.model);
  if (models.length === 1) return `${noun} für ${fitmentLabelDe(models[0])}.`;
  if (models.length > 1 && make) return `${noun} für ${models.length} ${make}-Modelle.`;
  if (make) return `${noun} für ${make}.`;
  return `${noun}.`;
}

export function metaDescriptionDe(product, classification, fitment) {
  const answer = directAnswerDe(product, classification, fitment);
  const n = buttonCount(product.buttons);
  const specs = [n ? `${n} ${n === 1 ? 'Taste' : 'Tasten'}` : null, tidyFrequency(product.frequency), chipDe(product.transponder)]
    .filter(Boolean)
    .join(', ');
  return [answer, specs ? `${specs}.` : null].filter(Boolean).join(' ').slice(0, 155);
}

/** The supplier's German title, without their name in it (their codes are swapped later, as for the Dutch fields). */
const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', Oslash: 'Ø', oslash: 'ø', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', deg: '°', frac12: '½', times: '×' };
// Their titles carry HTML entities ("Schlüsselringe &Oslash; 80 mm"); a title is plain text.
const decode = (s) => s.replace(/&(#\d+|[a-zA-Z0-9]+);/g, (m, e) => (e[0] === '#' ? String.fromCodePoint(Number(e.slice(1))) : ENTITIES[e] ?? m));

export const germanTitle = (product) =>
  decode(String(product.title ?? '')).replace(/\s*\bA[\s-]?Key\b\s*/gi, ' ').replace(/\s{2,}/g, ' ').trim();

// Self-check: node scripts/product-copy-de.mjs
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('product-copy-de.mjs')) {
  const { strict: assert } = await import('node:assert');
  const p = { title: 'A-KEY Funkschlüssel', frequency: '315 MHz', buttons: 3, description: ['Abverkauf solange Vorrat reicht !!!', 'Hochwertiges Ersatzgehäuse mit drei Tasten und Bart.'] };
  const html = descriptionHtmlDe(p, { category: 'afstandsbedieningen', makes: ['Toyota'] }, { fitment: [], xrefs: [], tools: {} });
  assert.match(html, /US-amerikanische Frequenz/);
  assert.match(html, /Hochwertiges Ersatzgehäuse/);
  assert.doesNotMatch(html, /Abverkauf/);
  assert.match(html, /Passend für Toyota/);
  assert.equal(directAnswerDe(p, { category: 'afstandsbedieningen', makes: ['VW'] }, [{ make: 'VW', model: 'Golf', from: 2014 }]), 'Funkschlüssel für VW Golf ab 2014.');
  assert.equal(directAnswerDe(p, { category: 'behuizingen', makes: ['BMW'] }, [{ make: 'BMW', model: '1-serie F20' }]), 'Schlüsselgehäuse für BMW 1er F20.');
  assert.match(metaDescriptionDe({ transponder: 'PCF7945A und 7953A' }, { category: 'afstandsbedieningen', makes: [] }, []), /PCF7945A und 7953A/);
  assert.equal(germanTitle(p), 'Funkschlüssel');
  assert.equal(germanTitle({ title: 'SR-80 Schlüsselringe &Oslash; 80 mm' }), 'SR-80 Schlüsselringe Ø 80 mm');
  console.log('product-copy-de: OK');
}
