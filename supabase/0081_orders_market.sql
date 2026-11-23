-- ============================================================================
-- 0081: one orders table, two countries.
--
-- Run after 0080_orders_sleutelcode.sql. Idempotent — safe to re-run.
--
-- The German shop at schluesselfuerauto.de is the same codebase and the same
-- Supabase project as autosleutel24.nl, selected at build time by
-- NEXT_PUBLIC_MARKET. Without a column saying which country an order came from,
-- the CRM blends two countries into one list: Dutch and German orders sort
-- together, the office cannot tell which parcel goes where, and every revenue
-- figure silently mixes markets.
--
-- Three changes, each for a reason that bites on the first German order:
--
--  1. market       — which shop took the order. Defaults to 'nl' so every
--                    existing row is correct without a backfill script.
--
--  2. vat_rate     — the rate actually charged, stored per order rather than
--                    read from code at report time. Today both markets charge
--                    0.21: under the EU-wide EUR 10,000 distance-selling
--                    threshold a Dutch seller owes Dutch VAT on German consumer
--                    orders. Once that threshold is passed and OSS registration
--                    is in place, German orders become 0.19 — and from that day
--                    on, orders either side of the switch must keep the rate
--                    they were charged. total_ex_vat and total_vat are already
--                    stored; without the rate beside them a later audit cannot
--                    reproduce how they were reached.
--
--  3. kenteken     — nullable. It is a Dutch registration number. A German
--                    customer has a Kennzeichen, and for key work the useful
--                    identifier is the Fahrzeugschein or the FIN. The column
--                    keeps its name (the CRM and the order emails read it) but
--                    must not be required outside the Netherlands.
--
-- NOT a VAT switch. This migration only makes the rate recordable. Changing
-- what German customers are charged is a one-line change to de.vatRate in
-- src/config/market.ts, and must not happen before OSS registration — charging
-- 19% without it collects German VAT with no registration to remit it against.
-- ============================================================================

alter table public.orders
  add column if not exists market text not null default 'nl';

alter table public.orders
  add column if not exists vat_rate numeric(5, 4);

-- Only the two shops that exist. A typo in a build env var should fail loudly
-- at insert rather than quietly create a third market nobody reports on.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_market_check'
  ) then
    alter table public.orders
      add constraint orders_market_check check (market in ('nl', 'de'));
  end if;
end $$;

-- Backfill the rate for rows written before it was recorded. Every one of them
-- predates the German shop, so they were all charged the Dutch 21%.
update public.orders
   set vat_rate = 0.2100
 where vat_rate is null;

-- Dutch registration number: required in NL, meaningless in DE.
do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public'
       and table_name = 'orders'
       and column_name = 'kenteken'
       and is_nullable = 'NO'
  ) then
    alter table public.orders alter column kenteken drop not null;
  end if;
end $$;

-- The office opens one country at a time; reporting splits on it too.
create index if not exists orders_market_created_idx
  on public.orders (market, created_at desc);
