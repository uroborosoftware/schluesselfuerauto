import { after } from 'next/server';
import { getShopProducts } from '@/lib/shopCatalog';
import { supabaseStore } from '@/lib/chat/store';
import { supabaseKnowledge } from '@/lib/chat/knowledge';
import { callAnthropic } from '@/lib/chat/anthropic';
import { createChatHandler } from '@/lib/chat/handler';
import { IP_LIMIT_PER_MINUTE, chatEnabled, chatIp, createIpLimiter, createSpendGuard, monthlyTokenLimit } from '@/lib/chat/guards';
import { rateLimit, tooManyRequests } from '@/lib/rateLimit';

/*
 * POST /api/chat: the webshop chat agent.
 *
 * Does not exist (404) unless CHAT_AGENT_ENABLED=1 and ANTHROPIC_API_KEY are
 * both set in the environment. The browser carries the conversation; every
 * request holds the whole history and is checked as hostile (lib/chat/guards.ts).
 * After each turn the conversation is saved (lib/chat/store.ts). The server log
 * gets one line with counts and tool names, never the customer's text.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const handle = createChatHandler({
  env: () => process.env,
  ipAllowed: createIpLimiter(IP_LIMIT_PER_MINUTE, 60_000),
  spend: createSpendGuard(monthlyTokenLimit(process.env)),
  callModel: callAnthropic,
  // One knowledge reader per Worker isolate: it keeps the rows for five minutes.
  deps: { products: () => getShopProducts(), knowledge: supabaseKnowledge(process.env) },
  log: (line) => console.info('chat', JSON.stringify(line)),
  store: supabaseStore(process.env),
  // Written after the reply has been sent; on Cloudflare this runs through the Worker's waitUntil.
  defer: (work) => after(work),
});

/**
 * Is the chat on? Asked by the browser (components/ChatAgent/ChatSlot.tsx)
 * because the pages are built and cached ahead: an answer baked into them would
 * ignore a variable set on the Worker. Kept by the browser for five minutes.
 */
export function GET(): Response {
  return Response.json({ on: chatEnabled(process.env) }, { headers: { 'cache-control': 'public, max-age=300' } });
}

/*
 * The limits inside the handler live in the memory of one Worker isolate, so
 * they start at zero on every new one. These are shared by all of them: per
 * visitor per hour and per day, and for the whole shop per day, because every
 * message costs money. One visitor alone can never use up the day of the shop.
 */
export async function POST(request: Request): Promise<Response> {
  if (chatEnabled(process.env)) {
    const ip = chatIp(request);
    if (!(await rateLimit(`chat:${ip}`, 60, 3600)).ok) return tooManyRequests(3600);
    if (!(await rateLimit(`chat-day:${ip}`, 200, 86400)).ok) return tooManyRequests(86400);
    if (!(await rateLimit('chat:all', 1500, 86400)).ok) {
      console.error('Chat stopped for today: 1500 messages');
      return tooManyRequests(86400);
    }
  }
  return handle(request);
}
