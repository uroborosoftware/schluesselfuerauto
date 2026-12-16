import { createContactHandler } from '@/lib/chat/handler';
import { chatEnabled, chatIp, createIpLimiter } from '@/lib/chat/guards';
import { saveChatLead } from '@/lib/chat/leads';
import { supabaseStore } from '@/lib/chat/store';
import { rateLimit, tooManyRequests } from '@/lib/rateLimit';

/*
 * POST /api/chat/contact: the customer sent the call-me-back form in the chat.
 * Saves it as a lead and mails the office (lib/chat/leads.ts), and writes the
 * number on the kept conversation. 404 unless the chat is switched on (same
 * switch as /api/chat). Five an hour per visitor, like the price request form.
 */
export const dynamic = 'force-dynamic';

const handle = createContactHandler({
  env: () => process.env,
  ipAllowed: createIpLimiter(5, 60_000),
  store: supabaseStore(process.env),
  saveLead: saveChatLead,
});

export async function POST(request: Request): Promise<Response> {
  if (chatEnabled(process.env) && !(await rateLimit(`chat-lead:${chatIp(request)}`, 5, 3600)).ok) return tooManyRequests(3600);
  return handle(request);
}
