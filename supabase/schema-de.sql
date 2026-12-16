-- Bootstrap for a new Supabase project (Postgres 15+).
begin;

create extension if not exists pgcrypto;

-- 0081: keep the market and VAT rate on each order. German checkout can omit
-- the Dutch registration number. Checkout supplies the actual VAT rate.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  status text not null default 'pending',
  email text not null,
  name text not null,
  phone text not null default '',
  street text not null,
  postcode text not null,
  city text not null,
  kenteken text,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  subtotal_inc numeric(12, 2) not null,
  shipping_cost numeric(12, 2) not null,
  total_inc numeric(12, 2) not null,
  total_ex_vat numeric(12, 2) not null,
  total_vat numeric(12, 2) not null,
  market text not null default 'nl' constraint orders_market_check check (market in ('nl', 'de')),
  vat_rate numeric(5, 4) not null default 0.2100,
  needs_technician boolean not null default false,
  internal_note text,
  mollie_payment_id text unique,
  paid_at timestamptz,
  carrier text,
  tracking_code text,
  created_at timestamptz not null default now()
);

comment on table public.orders is
  'Used by src/app/api/checkout/route.ts, src/app/api/checkout/webhook/route.ts, src/lib/orderFinalize.ts, src/app/bedankt/page.tsx, src/app/api/orders/shipped/route.ts and the order-linked pages/actions in src/app/review/.';

create index if not exists orders_market_created_idx
  on public.orders (market, created_at desc);

-- 0076: catalog overrides, keyed by supplier slug. CRM role lookup is absent
-- in this project, so the app accesses these rows through the service role.
create table if not exists public.product_overrides (
  slug text primary key,
  published boolean,
  price_override numeric,
  cost_override numeric,
  title_override text,
  description_override text,
  image_override text,
  images text[] not null default '{}',
  meta_title_override text,
  meta_description_override text,
  excerpt_override text,
  direct_answer_override text,
  track_stock boolean not null default false,
  stock_quantity integer not null default 0,
  featured boolean not null default false,
  internal_note text,
  created_at timestamptz not null default now()
);

comment on table public.product_overrides is
  'Read by src/lib/shopCatalog.ts and updated by the stock RPC called from src/lib/orderFinalize.ts.';

-- 0078: verified orders get one review per product. Open reviews can have
-- a null order_id and are saved unpublished until approved.
-- Review and approval tokens are derived by src/lib/reviewToken.ts.
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  order_id uuid references public.orders (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text not null,
  author_name text not null,
  photos text[] not null default '{}',
  verified boolean not null default true,
  email text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_slug, order_id)
);

comment on table public.product_reviews is
  'Used by src/lib/reviews.ts, src/app/review/actions.ts, src/app/review/[order]/[token]/page.tsx and src/app/review/goedkeuren/[id]/[token]/page.tsx.';

create index if not exists product_reviews_slug_idx
  on public.product_reviews (product_slug, published_at desc)
  where published_at is not null;

create index if not exists product_reviews_order_id_idx
  on public.product_reviews (order_id);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text,
  service text not null,
  location text,
  postcode text,
  kenteken text,
  name text not null,
  phone text,
  email text,
  scenario text,
  source text not null,
  created_at timestamptz not null default now()
);

comment on table public.leads is
  'Written by src/app/offerte/actions.ts and src/app/api/checkout/route.ts.';

alter table public.orders enable row level security;
alter table public.product_overrides enable row level security;
alter table public.product_reviews enable row level security;
alter table public.leads enable row level security;

revoke all on table public.orders, public.product_overrides,
  public.product_reviews, public.leads from public, anon, authenticated;
grant select, insert, update, delete on table public.orders, public.product_overrides,
  public.product_reviews, public.leads to service_role;

-- 0078: public object URLs use the bucket flag. Uploads use the service role,
-- which bypasses storage.objects RLS, so no client storage policy is needed.
-- Allow both formats and the 4 MiB input limit used by review/actions.ts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 4194304, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 0079: decrement tracked stock atomically and floor it at zero.
create or replace function public.decrement_product_stock(p_slug text, p_qty integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_left integer;
begin
  if p_slug is null or coalesce(p_qty, 0) <= 0 then
    return null;
  end if;

  update public.product_overrides
     set stock_quantity = greatest(stock_quantity - p_qty, 0)
   where slug = p_slug
     and track_stock is true
  returning stock_quantity into v_left;

  return v_left;
end;
$$;

revoke all on function public.decrement_product_stock(text, integer) from public, anon, authenticated;
grant execute on function public.decrement_product_stock(text, integer) to service_role;

-- 0077 is disabled for this standalone project. Enable only with a configured
-- shipping notification endpoint and secret.
-- -- Shipped e-mail: when the office sets a webshop order to 'shipped' in the CRM,
-- -- the database asks the shop to e-mail the customer their track & trace.
-- --
-- -- Run once, AFTER the shop is live on its own domain. Replace the two
-- -- placeholders first:
-- --   https://SHOP-DOMEIN.nl   → the shop's public address
-- --   VUL-HIER-HET-GEHEIM-IN   → the same value as ORDER_WEBHOOK_SECRET in Vercel
-- -- Needs the pg_net extension (Database → Extensions → pg_net).
--
-- create extension if not exists pg_net;
--
-- create or replace function public.notify_order_shipped()
-- returns trigger
-- language plpgsql
-- security definer
-- set search_path = public
-- as $$
-- begin
--   perform net.http_post(
--     url     := 'https://SHOP-DOMEIN.nl/api/orders/shipped',
--     headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', 'VUL-HIER-HET-GEHEIM-IN'),
--     body    := jsonb_build_object('record', jsonb_build_object('id', new.id, 'status', new.status),
--                                   'old_record', jsonb_build_object('status', old.status))
--   );
--   return new;
-- end $$;
--
-- drop trigger if exists orders_notify_shipped on public.orders;
-- create trigger orders_notify_shipped
--   after update of status on public.orders
--   for each row
--   when (new.status = 'shipped' and old.status is distinct from 'shipped')
--   execute function public.notify_order_shipped();

notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Same text as supabase/0085_de_sync.sql; change both.
-- ---------------------------------------------------------------------------
-- Everything the December 2026 sync with the Dutch shop needs in the German
-- Supabase project: invoices, order follow-up dates, the discount code with its
-- unsubscribe list, and the retention function.
--
-- Run once in the SQL editor of the GERMAN project. Additive and idempotent:
-- safe to run twice, changes no existing row. The shop works before it has run
-- (orders are created, paid and confirmed); only the invoice, the order status
-- page and the discount code need it. The same text is at the end of
-- schema-de.sql for a new project.
begin;

-- 1. Invoices (src/lib/invoice.ts, src/lib/invoiceFile.ts). One header per paid
--    order with its own snapshot of names and amounts, so it stays reproducible
--    even if the order row is edited later.
--
--    The seller (CarKey24) also invoices from the Dutch shop, in another
--    database with its own I-00042 series. Two databases cannot share one
--    counter, so this shop has a series of its own: DE-10001, DE-10002, …
create sequence if not exists public.sales_invoice_number_seq start with 10001;

create table if not exists public.sales_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default ('DE-' || nextval('public.sales_invoice_number_seq')),
  issue_date date not null default ((now() at time zone 'Europe/Amsterdam')::date),
  biller_name text not null,
  biller_street text not null,
  biller_postcode text not null,
  biller_city text not null,
  biller_email text,
  biller_phone text,
  biller_kvk text,
  biller_btw text,
  client_name text not null,
  client_street text,
  client_postcode text,
  client_city text,
  client_email text,
  client_phone text,
  client_btw text,
  notes text,
  subtotal numeric(12, 2) not null,
  vat_total numeric(12, 2) not null,
  total numeric(12, 2) not null,
  status text not null default 'betaald',
  paid_at timestamptz,
  anonymised_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.sales_invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.sales_invoices (id) on delete cascade,
  line_no integer not null,
  description text not null,
  quantity numeric(10, 2) not null,
  unit_price numeric(12, 2) not null, -- excl. VAT
  vat_rate numeric(5, 2) not null,    -- percent, e.g. 21.00
  unique (invoice_id, line_no)
);

-- 2. Orders: the link to the invoice, and the dates and the return note that the
--    order page (/bestellung/…) and the withdrawal form show or store.
alter table public.orders add column if not exists invoice_id uuid references public.sales_invoices (id) on delete set null;
create unique index if not exists orders_invoice_id_idx on public.orders (invoice_id) where invoice_id is not null;
alter table public.orders add column if not exists shipped_at timestamptz;
alter table public.orders add column if not exists delivered_at timestamptz;
alter table public.orders add column if not exists return_requested_at timestamptz;
alter table public.orders add column if not exists return_reason text;
alter table public.orders add column if not exists anonymised_at timestamptz;

-- 3. The discount code: proof of consent on the lead (two steps since 0086).
--    The form asks for an address only, so a lead may come without a name.
alter table public.leads alter column name drop not null;
alter table public.leads add column if not exists status text;
alter table public.leads add column if not exists consent_marketing boolean not null default false;
alter table public.leads add column if not exists consent_at timestamptz;
alter table public.leads add column if not exists consent_text_version text;
alter table public.leads add column if not exists consent_ip inet;
alter table public.leads add column if not exists anonymised_at timestamptz;

-- One row per address that must never get marketing mail (again). Lower-case
-- address as the key. Removing a row is a deliberate act by the office.
create table if not exists public.marketing_suppressions (
  email text primary key check (email = lower(email)),
  reason text not null check (reason in ('unsubscribed', 'complained', 'bounced')),
  source text,
  created_at timestamptz not null default now()
);

-- 4. Access: the shop uses the service role; nobody else sees these tables.
alter table public.sales_invoices enable row level security;
alter table public.sales_invoice_lines enable row level security;
alter table public.marketing_suppressions enable row level security;

revoke all on table public.sales_invoices, public.sales_invoice_lines,
  public.marketing_suppressions from public, anon, authenticated;
grant select, insert, update, delete on table public.sales_invoices,
  public.sales_invoice_lines, public.marketing_suppressions to service_role;
revoke all on sequence public.sales_invoice_number_seq from public, anon, authenticated;
grant usage, select on sequence public.sales_invoice_number_seq to service_role;

-- 5. Retention and deletion requests, as one function.
--
-- The privacy policy (section 8) promises: invoice data 7 years, other customer
-- data at most 2 years after the last contact, and erasure on request. This
-- anonymises rather than deletes: the order row stays (number, items, status,
-- invoice link), the person disappears from it.
--
--   select * from public.anonymise_customer_data();                  -- the periodic run
--   select * from public.anonymise_customer_data('max@example.com'); -- one person's request, any age
--
-- A request does not touch invoices younger than 7 years: the legal duty to
-- keep them comes first (Art. 17 Abs. 3 lit. b DSGVO), and the customer is told
-- so. marketing_suppressions is kept on purpose: it is the only way to keep
-- honouring an unsubscribe. Reviews stay online under the name the writer
-- chose; the address behind them goes.
create or replace function public.anonymise_customer_data(p_email text default null)
returns table (orders_done integer, leads_done integer, invoices_done integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_cutoff timestamptz := now() - interval '2 years';
  v_fiscal date := ((now() at time zone 'Europe/Amsterdam')::date - interval '7 years')::date;
begin
  -- Reviews: only the address behind them (reviews by non-buyers carry one).
  update public.product_reviews r
     set email = null
   where r.email is not null
     and ((v_email is null and r.created_at < v_cutoff) or lower(r.email) = v_email);

  update public.orders o
     set name = '[verwijderd]',
         email = 'verwijderd-' || o.id || '@anoniem.invalid',
         phone = '',
         street = '[verwijderd]',
         kenteken = null,
         internal_note = null,
         return_reason = case when o.return_reason is null then null else '[verwijderd]' end,
         anonymised_at = now()
   where o.anonymised_at is null
     and ((v_email is null and o.created_at < v_cutoff) or lower(o.email) = v_email);
  get diagnostics orders_done = row_count;

  update public.leads l
     set name = case when l.name is null then null else '[verwijderd]' end,
         email = case when l.email is null then null else 'verwijderd-' || l.id || '@anoniem.invalid' end,
         phone = null,
         kenteken = null,
         scenario = null,
         consent_marketing = false,
         consent_ip = null,
         anonymised_at = now()
   where l.anonymised_at is null
     and ((v_email is null and l.created_at < v_cutoff) or lower(l.email) = v_email);
  get diagnostics leads_done = row_count;

  -- Invoices: only past the legal term, never on request.
  update public.sales_invoices i
     set client_name = '[verwijderd]', client_street = null, client_postcode = null,
         client_email = null, client_phone = null, client_btw = null,
         anonymised_at = now()
   where i.anonymised_at is null and v_email is null and i.issue_date < v_fiscal;
  get diagnostics invoices_done = row_count;

  return next;
end;
$$;

revoke all on function public.anonymise_customer_data(text) from public, anon, authenticated;
grant execute on function public.anonymise_customer_data(text) to service_role;

notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Same text as supabase/0086_marketing.sql; change both.
-- Marketing mail with double opt-in (src/lib/marketing), for the GERMAN project.
--
-- Run once in the SQL editor, AFTER 0085_de_sync.sql and before the new version
-- of the shop is deployed. Additive and idempotent: safe to run twice, changes
-- no existing row. Until it has run, orders and checkout work as before; the
-- discount form answers "try again later" and no marketing mail is sent.
begin;

-- 1. Consent in two steps, on the record it was given with: the order (box in
--    the checkout) or the lead (discount code form).
--      consent_requested_at/_ip, consent_text_version  the form was sent; pending
--      consent_marketing = true, consent_at, consent_ip  the button behind the
--                                                        mailed link was pressed
--    An unsubscribe sets consent_marketing to false; the dates stay as proof.
alter table public.orders add column if not exists consent_marketing boolean not null default false;
alter table public.orders add column if not exists consent_text_version text;
alter table public.orders add column if not exists consent_requested_at timestamptz;
alter table public.orders add column if not exists consent_requested_ip inet;
alter table public.orders add column if not exists consent_at timestamptz;
alter table public.orders add column if not exists consent_ip inet;
alter table public.leads add column if not exists consent_requested_at timestamptz;
alter table public.leads add column if not exists consent_requested_ip inet;

-- 2. Send log. One row per flow per order/lead: the unique key is what stops a
--    second mail when two runs overlap. ref is 'o-<order id>' or 'l-<lead id>'.
create table if not exists public.marketing_sends (
  id uuid primary key default gen_random_uuid(),
  flow text not null,
  ref text not null,
  email text not null,
  status text not null default 'sent' check (status in ('sent', 'failed')),
  provider_id text,
  sent_at timestamptz not null default now(),
  unique (flow, ref)
);
create index if not exists marketing_sends_email_idx on public.marketing_sends (email);
create index if not exists marketing_sends_provider_idx on public.marketing_sends (provider_id) where provider_id is not null;

-- 3. What Resend reports about those mails: delivered, delivery_delayed,
--    bounced, complained. No opens, no clicks, no address.
create table if not exists public.marketing_events (
  id uuid primary key default gen_random_uuid(),
  svix_id text not null unique,
  provider_id text not null,
  type text not null check (type in ('delivered', 'delivery_delayed', 'bounced', 'complained')),
  occurred_at timestamptz not null default now()
);
create index if not exists marketing_events_provider_idx on public.marketing_events (provider_id);

-- 4. Access: the shop uses the service role; nobody else sees these tables.
alter table public.marketing_sends enable row level security;
alter table public.marketing_events enable row level security;
revoke all on table public.marketing_sends, public.marketing_events from public, anon, authenticated;
grant select, insert, update, delete on table public.marketing_sends, public.marketing_events to service_role;

-- 5. Retention: the function of 0085 (see there for how to call it), extended
--    with what this file adds. New compared to 0085:
--      - consent IP addresses go together with the person;
--      - a contact counts from its last consent step, not only from its creation;
--      - requests never confirmed go after 14 days (the link is valid for 7);
--      - send log and delivery events go after 2 years, or on request.
--    marketing_suppressions stays on purpose, also after a request.
create or replace function public.anonymise_customer_data(p_email text default null)
returns table (orders_done integer, leads_done integer, invoices_done integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_cutoff timestamptz := now() - interval '2 years';
  v_pending timestamptz := now() - interval '14 days';
  v_fiscal date := ((now() at time zone 'Europe/Amsterdam')::date - interval '7 years')::date;
begin
  -- Reviews: only the address behind them (reviews by non-buyers carry one).
  update public.product_reviews r
     set email = null
   where r.email is not null
     and ((v_email is null and r.created_at < v_cutoff) or lower(r.email) = v_email);

  -- Delivery events first: they are found through the send log.
  delete from public.marketing_events e
   where (v_email is null and e.occurred_at < v_cutoff)
      or e.provider_id in (select s.provider_id from public.marketing_sends s where lower(s.email) = v_email);
  delete from public.marketing_sends s
   where (v_email is null and s.sent_at < v_cutoff) or lower(s.email) = v_email;

  -- Asked for marketing mail, never confirmed. A discount request is nothing but that, so the row goes.
  if v_email is null then
    delete from public.leads l
     where l.source = 'webshop_kupon' and not l.consent_marketing and l.consent_at is null
       and l.consent_requested_at < v_pending;
    update public.orders o
       set consent_requested_at = null, consent_requested_ip = null, consent_text_version = null
     where not o.consent_marketing and o.consent_at is null
       and o.consent_requested_at < v_pending;
  end if;

  update public.orders o
     set name = '[verwijderd]',
         email = 'verwijderd-' || o.id || '@anoniem.invalid',
         phone = '',
         street = '[verwijderd]',
         kenteken = null,
         internal_note = null,
         return_reason = case when o.return_reason is null then null else '[verwijderd]' end,
         consent_marketing = false,
         consent_ip = null,
         consent_requested_ip = null,
         anonymised_at = now()
   where o.anonymised_at is null
     and ((v_email is null and o.created_at < v_cutoff) or lower(o.email) = v_email);
  get diagnostics orders_done = row_count;

  update public.leads l
     set name = case when l.name is null then null else '[verwijderd]' end,
         email = case when l.email is null then null else 'verwijderd-' || l.id || '@anoniem.invalid' end,
         phone = null,
         kenteken = null,
         scenario = null,
         consent_marketing = false,
         consent_ip = null,
         consent_requested_ip = null,
         anonymised_at = now()
   where l.anonymised_at is null
     and ((v_email is null and greatest(l.created_at, l.consent_requested_at, l.consent_at) < v_cutoff) or lower(l.email) = v_email);
  get diagnostics leads_done = row_count;

  -- Invoices: only past the legal term, never on request.
  update public.sales_invoices i
     set client_name = '[verwijderd]', client_street = null, client_postcode = null,
         client_email = null, client_phone = null, client_btw = null,
         anonymised_at = now()
   where i.anonymised_at is null and v_email is null and i.issue_date < v_fiscal;
  get diagnostics invoices_done = row_count;

  return next;
end;
$$;

revoke all on function public.anonymise_customer_data(text) from public, anon, authenticated;
grant execute on function public.anonymise_customer_data(text) to service_role;

notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Same text as supabase/0087_chat.sql; change both.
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
