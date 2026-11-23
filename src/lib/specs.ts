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

// Longest first, so "hoogwaardig kunststof" wins over "kunststof".
const VALUE_DE: [RegExp, string][] = ([
  ['hoogwaardig kunststof', 'hochwertiger Kunststoff'],
  ['knoppen voor schuifdeuren', 'Tasten für Schiebetüren'],
  ['met batterijhouder', 'mit Batteriehalter'],
  ['zonder batterijhouder', 'ohne Batteriehalter'],
  ['zonder embleem', 'ohne Emblem'],
  ['zonder emble', 'ohne Emblem'],
  ['paniekknop', 'Paniktaste'],
  ['hoogwaardig', 'hochwertig'],
  ['kunststof', 'Kunststoff'],
  ['metaal', 'Metall'],
  ['zwart', 'schwarz'],
  ['zilver', 'silber'],
  ['grijs', 'grau'],
  ['blauw', 'blau'],
  ['oranje', 'orange'],
  ['geel', 'gelb'],
  ['messing', 'Messing'],
  ['chroom', 'Chrom'],
  ['incl\\.+', 'inkl.'],
  ['en', 'und'],
  ['met', 'mit'],
] as const).map(([nl, de]) => [new RegExp(`(?<![\\p{L}])${nl}(?![\\p{L}])`, 'giu'), de]);

export function specLabel(label: string): string {
  return MARKET.id === 'de' ? LABEL_DE[label] ?? label : label;
}

export function specValue(value: string): string {
  if (MARKET.id !== 'de') return value;
  return VALUE_DE.reduce((v, [re, de]) => v.replace(re, de), String(value)).replace(/\/\s*ohne/g, ', ohne');
}
