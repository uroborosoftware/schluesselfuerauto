-- The shop's own chat assistant (src/lib/chat, /api/chat): the conversations,
-- the answers the owner has confirmed, and the function that deletes
-- conversations after 90 days.
--
-- Run once in the SQL editor of the GERMAN project. Additive and idempotent:
-- safe to run twice, changes no existing row. The chat works before it has run;
-- it then keeps no conversations and has no confirmed answers.
begin;

-- 1. One row per conversation, rewritten after every turn (src/lib/chat/store.ts).
--    Card numbers and IBANs are taken out before a row is written. phone is
--    filled only when the customer sends the call-back form; the request
--    itself is a row in public.leads (source 'webchat').
create table if not exists public.agent_conversations (
  conversation_id text primary key,
  channel text not null default 'webchat',
  status text,
  summary text,
  transcript jsonb,
  metadata jsonb,
  phone text,
  outcome text,
  created_at timestamptz not null default now()
);
create index if not exists agent_conversations_created_at_idx on public.agent_conversations (created_at);

-- 2. Answers the owner has confirmed (src/lib/chat/knowledge.ts). Starts empty.
--    Only rows with status 'confirmed' are told to customers; 'unknown' and
--    'proposed' rows are questions the assistant must NOT answer. Topics:
--    see KNOWLEDGE_TOPICS in knowledge.ts. A change reaches the chat within
--    about five minutes.
create table if not exists public.agent_knowledge (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  question text not null,
  answer text,
  rule text,
  status text not null default 'unknown' check (status in ('confirmed', 'unknown', 'proposed')),
  created_at timestamptz not null default now()
);

-- 3. Access: the shop uses the service role; nobody else sees these tables.
alter table public.agent_conversations enable row level security;
alter table public.agent_knowledge enable row level security;
revoke all on table public.agent_conversations, public.agent_knowledge from public, anon, authenticated;
grant select, insert, update, delete on table public.agent_conversations, public.agent_knowledge to service_role;

-- 4. Retention. The privacy page promises 90 days, so this must run DAILY:
--    GET /api/privacy/retention calls it, together with anonymise_customer_data().
--
--    select public.delete_old_chats();   -- number of conversations deleted
--
--    One person's request, any age (the number as stored, +49…):
--    delete from public.agent_conversations where phone = '+4915123456789';
--    A chat without a number cannot be traced to a person by us; with a text
--    the person remembers it can be found in the transcript column.
create or replace function public.delete_old_chats()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_done integer;
begin
  delete from public.agent_conversations c where c.created_at < now() - interval '90 days';
  get diagnostics v_done = row_count;
  return v_done;
end;
$$;

revoke all on function public.delete_old_chats() from public, anon, authenticated;
grant execute on function public.delete_old_chats() to service_role;

notify pgrst, 'reload schema';

commit;
