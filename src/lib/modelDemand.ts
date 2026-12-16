/*
 * Models people type most with "sleutel" or "sleutelbehuizing" in the Netherlands and
 * Belgium (Google Keyword Planner, December 2026), most searched first. Only used for
 * order: which of the models a part fits are named first. It never adds a model.
 */
const SEARCHED = [
  'Fiat 500', 'Toyota Aygo', 'Peugeot 107', 'Citroën C1', 'Mercedes-Benz Vito', 'Opel Corsa', 'Opel Astra',
  'Ford Ka', 'Nissan Qashqai', 'Fiat Panda', 'Audi A3', 'Citroën C3', 'Volvo V70', 'Opel Agila', 'Peugeot 207',
  'Suzuki Swift', 'Seat Leon', 'Renault Clio', 'Volkswagen Polo', 'Volkswagen Golf', 'Mini Cooper', 'Toyota Yaris',
  'Ford Focus', 'Peugeot Partner', 'Citroën Berlingo', 'Peugeot 206', 'Peugeot 307',
].map((m) => m.toLowerCase());

/** Place in the list, or Infinity. "Opel Corsa D" counts as Corsa; "Fiat 500L" is another car than the 500. */
export function demandRank(make: string, model: string): number {
  const name = `${make} ${model}`.toLowerCase();
  const at = SEARCHED.findIndex((m) => name === m || name.startsWith(`${m} `));
  return at < 0 ? Infinity : at;
}

/** Most searched first, the rest in the order they came. */
export function byDemand<T extends { make: string; model: string }>(fits: T[]): T[] {
  const rank = new Map(fits.map((f) => [f, demandRank(f.make, f.model)]));
  return [...fits].sort((a, b) => (rank.get(a) === rank.get(b) ? 0 : rank.get(a)! - rank.get(b)!));
}
