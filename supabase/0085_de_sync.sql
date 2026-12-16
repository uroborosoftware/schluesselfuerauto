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
