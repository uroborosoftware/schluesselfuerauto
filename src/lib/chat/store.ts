import { createClient } from '@supabase/supabase-js';
import type { ChatMessage } from './guards';
import type { ChatTurnResult } from './agent';

/*
 * Where a webshop chat is kept: the table agent_conversations in the German
 * shop's own Supabase project (supabase/0087_chat.sql; the Dutch shop uses a
 * table of the same name in its CRM). There is no screen for it in Germany:
 * the office reads it in the Supabase table editor. Rows older than
 * CHAT_RETENTION_DAYS are deleted by delete_old_chats(), see
 * app/api/privacy/retention/route.ts.
 *
 * One row per conversation, rewritten after every turn. Pure builders up top
 * (checked by scripts/check-chat-agent.mts); the two functions that touch the
 * database are at the bottom and are handed to the handlers by the routes.
 */

export interface ConversationMeta {
  source: 'webshop';
  page: string | null;
  car: string | null;
  tools: string[];
  products: string[];
  handover: string | null;
  callback_form: boolean;
  user_turns: number;
  tokens: number;
  last_outcome: ChatTurnResult['outcome'];
}

export interface ConversationRow {
  conversation_id: string;
  channel: 'webchat';
  status: 'done';
  summary: string;
  /** Same shape as in the Dutch CRM. */
  transcript: { role: 'agent' | 'user'; message: string }[];
  metadata: ConversationMeta;
}

/**
 * Card numbers and IBANs out before anything is stored. The prompt already
 * refuses them; this is for the customer who types one anyway.
 */
export function redact(text: string): string {
  return text
    .replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?\b/g, '[IBAN entfernt]')
    .replace(/\b\d(?:[ -]?\d){12,18}\b/g, '[Nummer entfernt]');
}

const carLine = (car: ChatTurnResult['car']) =>
  car ? [car.make, car.model, car.year || null].filter(Boolean).join(' ') : null;

/** What is carried over from earlier turns: the car, the tools and products seen so far, a form once shown. */
export function mergeMeta(prev: Partial<ConversationMeta> | null | undefined, next: ConversationMeta): ConversationMeta {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return {
    ...next,
    page: next.page ?? (typeof prev?.page === 'string' ? prev.page : null),
    car: next.car ?? (typeof prev?.car === 'string' ? prev.car : null),
    tools: [...new Set([...list(prev?.tools), ...next.tools])],
    products: [...new Set([...list(prev?.products), ...next.products])].slice(0, 30),
    handover: next.handover ?? (typeof prev?.handover === 'string' ? prev.handover : null),
    callback_form: next.callback_form || prev?.callback_form === true,
    tokens: next.tokens + (typeof prev?.tokens === 'number' ? prev.tokens : 0),
  };
}

/** One line the office can read in the list without opening the conversation. */
export function summaryOf(meta: ConversationMeta, firstQuestion: string): string {
  const parts = [
    'Webchat',
    meta.car,
    meta.products.length ? `${meta.products.length} Produkte gezeigt` : null,
    meta.callback_form ? 'Rückrufformular gezeigt' : null,
    meta.handover ? `übergeben (${meta.handover})` : null,
  ].filter(Boolean);
  const first = firstQuestion.length > 140 ? `${firstQuestion.slice(0, 140)}…` : firstQuestion;
  return `${parts.join(' · ')}. Erste Frage: "${first}"`;
}

export function buildConversationRow(args: {
  conversationId: string;
  messages: ChatMessage[];
  turn: ChatTurnResult;
  page: string | null;
  prevMeta?: Partial<ConversationMeta> | null;
}): ConversationRow {
  const { conversationId, messages, turn, page } = args;
  const transcript = [
    ...messages.map((m) => ({ role: m.role === 'user' ? ('user' as const) : ('agent' as const), message: redact(m.content) })),
    { role: 'agent' as const, message: redact(turn.reply) },
  ];
  const metadata = mergeMeta(args.prevMeta, {
    source: 'webshop',
    page,
    car: carLine(turn.car),
    tools: turn.tools,
    products: turn.cards.map((c) => c.slug),
    handover: turn.handover,
    callback_form: Boolean(turn.lead),
    user_turns: messages.filter((m) => m.role === 'user').length,
    tokens: turn.tokens,
    last_outcome: turn.outcome,
  });
  const first = messages.find((m) => m.role === 'user')?.content ?? '';
  return {
    conversation_id: conversationId,
    channel: 'webchat',
    status: 'done',
    summary: summaryOf(metadata, redact(first)),
    transcript,
    metadata,
  };
}

/**
 * A phone number in international form. A leading 0 is a German number (+49);
 * a number with its own country code (+31, 0043 …) is kept as written.
 */
export function toE164(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  // "+49 (0)151 …": the bracketed 0 is only for calls within the country.
  const n = raw.replace(/\(0\)/, '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^0/, '+49').replace(/^\+490/, '+49');
  return /^\+[1-9]\d{7,14}$/.test(n) ? n : null;
}

/* ── the database ─────────────────────────────────────────────────────── */

export interface ConversationStore {
  /** Keep the conversation as it stands after this turn. */
  saveTurn(args: { conversationId: string; messages: ChatMessage[]; turn: ChatTurnResult; page: string | null }): Promise<void>;
  /** The customer left a number in the call-me-back form: put it on the conversation, next to the lead. */
  attachPhone(conversationId: string, phone: string): Promise<void>;
}

type Env = Record<string, string | undefined>;

/** PostgREST or Postgres saying the table is not there: the SQL has not been run yet. */
export const isMissingTable = (error: { code?: string } | null | undefined) => error?.code === 'PGRST205' || error?.code === '42P01';

const RETRY_MISSING_MS = 5 * 60_000;

/**
 * The store on the shop's own Supabase project, or null when it is not
 * configured (local development): the chat then works and keeps nothing. The
 * same goes for a database where 0087_chat.sql has not run: said once in the
 * log, then left alone for five minutes at a time. Failures are logged without
 * the conversation text and never reach the customer.
 *
 * The client is made per call: Workers may not share one request's connection
 * with another.
 */
export function supabaseStore(env: Env, now: () => number = Date.now): ConversationStore | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL || env.storage_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.storage_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const table = () => createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }).from('agent_conversations');

  let missingAt = -Infinity;
  let said = false;
  const absent = () => now() - missingAt < RETRY_MISSING_MS;
  const report = (what: string, error: { code?: string; message: string }) => {
    if (!isMissingTable(error)) return console.error(`chat store: ${what} failed:`, error.message);
    missingAt = now();
    if (!said) console.warn('chat store: no table agent_conversations, conversations are not kept. Run supabase/0087_chat.sql.');
    said = true;
  };

  return {
    async saveTurn({ conversationId, messages, turn, page }) {
      if (absent()) return;
      const prev = await table().select('metadata').eq('conversation_id', conversationId).maybeSingle();
      if (prev.error) report('reading the conversation', prev.error);
      if (absent()) return;
      const row = buildConversationRow({
        conversationId,
        messages,
        turn,
        page,
        prevMeta: (prev.data?.metadata as Partial<ConversationMeta> | null) ?? null,
      });
      // phone and outcome are left out on purpose: attachPhone owns them, and an upsert only touches the columns it is given.
      const { error } = await table().upsert(row, { onConflict: 'conversation_id' });
      if (error) report('saving the conversation', error);
    },
    async attachPhone(conversationId, phone) {
      if (absent()) return;
      const { error } = await table().upsert(
        { conversation_id: conversationId, channel: 'webchat', phone, outcome: 'success' },
        { onConflict: 'conversation_id' },
      );
      if (error) report('saving the phone number', error);
    },
  };
}
