import { MARKET } from '@/config/market';

/*
 * The specification table, as shown. The catalogue stores Dutch labels and
 * values (build-catalog.mjs), and code looks specs up by those labels
 * (answers.ts, the headline chips), so the data stays Dutch and only the
 * display is translated.
 */

const LABEL_DE: Record<string, string> = {
  Artikelnummer: 'Artikelnummer',
  Artikelcode: 'Artikelnummer',
  'Aantal knoppen': 'Anzahl Tasten',
  Kleur: 'Farbe',
  Materiaal: 'Material',
  Transponder: 'Transponder',
  Frequentie: 'Frequenz',
  Sleutelrohling: 'Schlüsselrohling',
  Sleutelbaard: 'Schlüsselbart',
  Printplaat: 'Platine',
};

// Longest first, so "hoogwaardig kunststof" wins over "kunststof". Digits bound a word too: XETO00EN is not "XETO00und".
const VALUE_DE: [RegExp, string][] = ([
  ['hoogwaardig kunststof', 'hochwertiger Kunststoff'],
  ['knoppen voor schuifdeuren', 'Tasten für Schiebetüren'],
  ['met batterijhouder', 'mit Batteriehalter'],
  ['zonder batterijhouder', 'ohne Batteriehalter'],
  ['zonder embleem', 'ohne Emblem'],
  ['naar keuze', 'nach Wahl'],
  ['niet meegeleverd', 'nicht im Lieferumfang'],
  ['model voor', 'Modell für'],
  ['zonder', 'ohne'],
  ['zonder emble', 'ohne Emblem'],
  ['paniekknop zijkant', 'Paniktaste seitlich'],
  ['paniekknop', 'Paniktaste'],
  ['alarmknop', 'Alarmtaste'],
  ['noodsleutel', 'Notschlüssel'],
  ['hoogwaardig', 'hochwertig'],
  ['kunststof', 'Kunststoff'],
  ['metaal', 'Metall'],
  ['zwart', 'schwarz'],
  ['zilver', 'silber'],
  ['grijs', 'grau'],
  ['blauw', 'blau'],
  ['oranje', 'orange'],
  ['geel', 'gelb'],
  ['rood', 'rot'],
  ['messing', 'Messing'],
  ['chroom', 'Chrom'],
  ['incl\\.+', 'inkl.'],
  ['en', 'und'],
  ['met', 'mit'],
] as const).map(([nl, de]) => [new RegExp(`(?<![\\p{L}\\d])${nl}(?![\\p{L}\\d])`, 'giu'), de]);

/**
 * The supplier notes are stored as the Dutch sentences build-catalog.mjs
 * (NOTE_RULES) emits; this is their German wording. A line that matches
 * nothing is returned unchanged, so a new rule shows up as Dutch in the leak
 * scan rather than disappearing.
 */
const NOTE_DE: Record<string, string> = {
  'Geleverd zonder sleutelblad; het blad bestelt u apart.': 'Ohne Schlüsselblatt geliefert; das Blatt bestellen Sie separat.',
  'De sleutelbaard kan van een andere fabrikant komen dan op de foto.': 'Der Schlüsselbart kann von einem anderen Hersteller stammen als auf dem Foto.',
  'Alleen de noodsleutel, zonder behuizing.': 'Nur der Notschlüssel, ohne Gehäuse.',
  'De vorm van de kop kan per fabrikant iets afwijken.': 'Die Kopfform kann je nach Hersteller leicht abweichen.',
  'Werkt alleen voor het automerk waarvoor hij is aangemaakt.': 'Funktioniert nur für die Fahrzeugmarke, für die er angelegt wurde.',
  // Not a condition on the right of withdrawal: a learned key is excluded, and value lost is Wertersatz.
  'Na een (poging tot) inleren is de sleutel niet meer te verkopen: retourneren kan, maar u krijgt dan niets terug.': 'Ein angelernter Schlüssel ist nicht mehr verkäuflich. Beim Widerruf eines angelernten Schlüssels kann dafür Wertersatz verlangt werden.',
  'Geen origineel onderdeel van de autofabrikant (aftermarket).': 'Kein Originalteil des Fahrzeugherstellers (Aftermarket).',
  'Knoppen en frequentie zijn in te stellen.': 'Tasten und Frequenz sind einstellbar.',
  'Lege behuizing voor de transponderchip van de startonderbreker.': 'Leergehäuse für den Transponderchip der Wegfahrsperre.',
};

export function supplierNote(line: string): string {
  if (MARKET.id !== 'de') return line;
  return (
    NOTE_DE[line] ??
    line
      .replace(/^Inhoud: (\d+) stuks?\.$/, 'Inhalt: $1 Stück.')
      .replace(/^Ondersteunde chiptypes: (.+)$/, 'Unterstützte Chiptypen: $1')
      .replace(/^Met (.+?)-chip\.$/, 'Mit $1-Chip.')
  );
}

/** Blade profile values the feed gives in Dutch ("naar keuze", "(niet meegeleverd)"). */
export function bladeValue(value: string | null): string | null {
  if (!value || MARKET.id !== 'de') return value;
  return value
    .replace(/naar keuze/i, 'nach Wahl')
    .replace(/niet meegeleverd/i, 'nicht im Lieferumfang')
    .replace(/^met noodsleutel$/i, 'mit Notschlüssel')
    .replace(/^zonder$/i, 'ohne')
    .replace(/^incl\.? /i, 'inkl. ');
}

export function specLabel(label: string): string {
  return MARKET.id === 'de' ? LABEL_DE[label] ?? label : label;
}

export function specValue(value: string): string {
  if (MARKET.id !== 'de') return value;
  return VALUE_DE.reduce((v, [re, de]) => v.replace(re, de), String(value)).replace(/\/\s*ohne/g, ', ohne');
}
