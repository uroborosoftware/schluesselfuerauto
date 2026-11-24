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
