/*
 * Advice articles for the market this build serves.
 *
 * The Dutch and German sets are NOT translations of each other. Each is
 * written against its own market's measured search demand, and the slugs
 * differ because the URL has to match the question being asked — a German
 * reader searches "autoschlüssel verloren was tun", not "autosleutel kwijt".
 *
 * Call sites import ADVIES and adviceBySlug from here as before; only which
 * module they resolve to changes.
 */
import { MARKET_ID } from '@/config/market';
import { ADVIES_NL } from './nl/advies';
import { ADVIES_DE } from './de/advies';

export type { Block, AdviceArticle } from './adviceTypes';
import type { AdviceArticle } from './adviceTypes';

export const ADVIES: AdviceArticle[] = MARKET_ID === 'de' ? ADVIES_DE : ADVIES_NL;

export const adviceBySlug = (slug: string) => ADVIES.find((a) => a.slug === slug);
