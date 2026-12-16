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
