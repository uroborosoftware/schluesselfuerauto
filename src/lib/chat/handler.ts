import { runChatTurn } from './agent';
import { handover } from './facts';
import { CONVERSATION_ID, chatEnabled, chatIp, validateBody, createIpLimiter, createSpendGuard } from './guards';
import { parseChatLead, type ChatLead } from './leads';
import type { ConversationStore } from './store';
import type { CallModel } from './anthropic';
import type { ChatLogLine } from './agent';
import type { ToolDeps } from './tools';

/*
 * The request handler behind POST /api/chat, with everything it depends on
 * injected: the route wires the real ones, scripts/check-chat-agent.mts wires
 * fakes. Order matters: the switch first (404 for everyone when off), then the
 * cheap limits, and only then the model.
 */

export const MAX_BODY_BYTES = 40_000;

export interface ChatHandlerConfig {
  env: () => Record<string, string | undefined>;
  ipAllowed: ReturnType<typeof createIpLimiter>;
  spend: ReturnType<typeof createSpendGuard>;
  callModel: CallModel;
  deps: ToolDeps;
  log?: (line: ChatLogLine) => void;
  /** Where conversations are kept (lib/chat/store.ts), or null when that is not configured. */
  store?: ConversationStore | null;
  /** Runs work after the response has gone out; the route passes Next's `after`. */
  defer?: (work: () => Promise<void>) => void;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function createChatHandler(cfg: ChatHandlerConfig) {
  return async function POST(request: Request): Promise<Response> {
    if (!chatEnabled(cfg.env())) return new Response(null, { status: 404 });

    if (!cfg.ipAllowed(chatIp(request))) return json({ error: 'rate_limited' }, 429);

    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return json({ error: 'too_long' }, 413);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'bad_request' }, 400);
    }
    const checked = validateBody(body);
    if (!checked.ok) return json({ error: checked.error }, checked.status);

    const turn = await runChatTurn({
      messages: checked.messages,
      deps: cfg.deps,
      callModel: cfg.callModel,
      spend: cfg.spend,
      log: cfg.log,
    });

    // Kept after the answer is on its way: a slow or failing database never delays or breaks a reply.
    const { store } = cfg;
    const { conversationId, page } = checked;
    if (store && conversationId) {
      const work = () => store.saveTurn({ conversationId, messages: checked.messages, turn, page });
      if (cfg.defer) cfg.defer(work);
      else await work().catch(() => undefined);
    }

    return json({
      reply: turn.reply,
      products: turn.cards,
      handover: turn.handover ? handover(turn.handover) : null,
      lead: turn.lead,
    });
  };
}

/**
 * POST /api/chat/contact: the customer sent the call-me-back form. Saves the
 * request the way the price request form does (lib/chat/leads.ts), then writes
 * the number on the kept conversation. Says so when the office did not get it:
 * the window then shows the phone and WhatsApp buttons instead of "sent".
 */
export function createContactHandler(
  cfg: Pick<ChatHandlerConfig, 'env' | 'ipAllowed' | 'store'> & { saveLead: (lead: ChatLead) => Promise<boolean> },
) {
  return async function POST(request: Request): Promise<Response> {
    if (!chatEnabled(cfg.env())) return new Response(null, { status: 404 });
    if (!cfg.ipAllowed(chatIp(request))) return json({ error: 'rate_limited' }, 429);
    if (Number(request.headers.get('content-length') ?? 0) > 4_000) return json({ error: 'too_long' }, 413);

    let body: { conversationId?: unknown; hp?: unknown } | null;
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ error: 'bad_request' }, 400);
    }
    // A field no person sees: only a bot fills it in. Told "sent", so it does not try again.
    if (body?.hp) return json({ ok: true });
    const lead = parseChatLead(body);
    if (!lead) return json({ error: 'bad_request' }, 400);
    if (!(await cfg.saveLead(lead).catch(() => false))) return json({ error: 'not_saved' }, 502);

    const id = typeof body?.conversationId === 'string' && CONVERSATION_ID.test(body.conversationId) ? body.conversationId : null;
    if (id && cfg.store) await cfg.store.attachPhone(id, lead.phone).catch(() => undefined);
    return json({ ok: true });
  };
}
