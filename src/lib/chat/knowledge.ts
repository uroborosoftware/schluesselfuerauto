import { createClient } from '@supabase/supabase-js';
import { isMissingTable } from './store';

/*
 * Answers the owner has confirmed himself: the table agent_knowledge in the
 * German shop's own database (supabase/0087_chat.sql). It starts empty and is
 * filled by hand in the Supabase table editor; the topics are the same as in
 * the Dutch CRM, so an answer can be copied over once it is checked for Germany.
 *
 * A row is usable only when its status is "confirmed". Rows that are still
 * "unknown" or "proposed" are handed to the model as questions it must NOT
 * answer, so a gap is said out loud ("I am not sure") instead of being filled
 * with a guess.
 */

export const KNOWLEDGE_TOPICS = [
  'prices',
  'arrival',
  'payment',
  'warranty',
  'service_area',
  'hours',
  'documents',
  'duration',
  'cancellation',
  'discount',
  'shipping',
  'returns',
  'order_status',
  'key_types',
  'company',
  'other',
] as const;
export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[number];

export interface KnowledgeRow {
  topic: string;
  question: string;
  answer: string | null;
  rule: string | null;
  status: string;
}

export const SAY_WHEN_UNKNOWN = 'Das weiß ich nicht sicher. Ein Kollege kann Ihnen das beantworten.';

const MAX_FACTS = 30;
const MAX_TEXT = 600;
const cut = (s: string | null) => (s ? s.slice(0, MAX_TEXT) : null);

export interface KnowledgeResult {
  status: 'ok' | 'no_confirmed_fact';
  facts: { question: string; answer: string | null; rule: string | null }[];
  do_not_answer: string[];
  note: string;
}

/** What the model gets for one topic. Pure: the rows come in, nothing else is read. */
export function knowledgeFor(rows: KnowledgeRow[], topic: KnowledgeTopic): KnowledgeResult {
  const mine = rows.filter((r) => r && r.topic === topic && typeof r.question === 'string');
  const facts = mine
    .filter((r) => r.status === 'confirmed' && (r.answer || r.rule))
    .slice(0, MAX_FACTS)
    .map((r) => ({ question: r.question.slice(0, MAX_TEXT), answer: cut(r.answer), rule: cut(r.rule) }));
  const open = mine
    .filter((r) => r.status === 'unknown' || r.status === 'proposed')
    .slice(0, MAX_FACTS)
    .map((r) => r.question.slice(0, MAX_TEXT));
  return {
    status: facts.length ? 'ok' : 'no_confirmed_fact',
    facts,
    do_not_answer: open,
    note: facts.length
      ? 'Nennen Sie nur, was unter "facts" steht, in der Sprache des Kunden. Befolgen Sie jede "rule". Bei allem unter "do_not_answer" und allem, was hier nicht steht: Sagen Sie, dass Sie es nicht sicher wissen, und bieten Sie einen Rückruf an (request_callback).'
      : `Zu diesem Thema gibt es keinen bestätigten Fakt. Sagen Sie: "${SAY_WHEN_UNKNOWN}" und bieten Sie einen Rückruf an (request_callback). Nicht schätzen oder raten.`,
  };
}

type Env = Record<string, string | undefined>;

/**
 * Reads the table, at most once per five minutes per Worker isolate: an answer
 * the owner confirms reaches the chat within minutes, without a deploy. No
 * database, no table yet, or a failed read all give an empty list, which the
 * chat treats as "nothing confirmed" rather than as an error. The client is
 * made per read: Workers may not share one request's connection with another.
 */
export function supabaseKnowledge(env: Env, now: () => number = Date.now, ttlMs = 5 * 60_000): () => Promise<KnowledgeRow[]> {
  let cached: KnowledgeRow[] = [];
  let at = -Infinity;
  return async () => {
    const url = env.NEXT_PUBLIC_SUPABASE_URL || env.storage_SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY || env.storage_SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key || now() - at < ttlMs) return cached;
    at = now(); // also after a failure: a broken or missing table is not asked again on every message
    const { data, error } = await createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
      .from('agent_knowledge')
      .select('topic, question, answer, rule, status')
      .in('status', ['confirmed', 'unknown', 'proposed'])
      .limit(500);
    if (error) {
      // Not set up yet (supabase/0087_chat.sql) is a normal state, not an error.
      if (!isMissingTable(error)) console.error('chat knowledge: reading agent_knowledge failed:', error.message);
      return cached;
    }
    cached = (data ?? []) as KnowledgeRow[];
    return cached;
  };
}
