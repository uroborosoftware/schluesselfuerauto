/*
 * The shape of an advice article. The articles themselves live per market in
 * ./nl/advies.ts and ./de/advies.ts — they are not translations of each other:
 * each market's set is written against that market's own search demand, and
 * the slugs differ because the URL has to match the question being asked.
 */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'tip'; text: string };

export interface AdviceArticle {
  slug: string;
  title: string;
  /** Under 60 characters, for the <title>. */
  seoTitle: string;
  description: string;
  intro: string;
  sections: { h2: string; blocks: Block[] }[];
  faq: { q: string; a: string }[];
  /** Where to go next in the shop. */
  links: { href: string; label: string }[];
  updated: string;
}

