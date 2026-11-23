-- ============================================================================
-- 0079: the shop can finally reduce its own stock.
--
-- Run after 0078_product_reviews.sql (main project). Idempotent.
--
-- Until now nothing ever wrote stock_quantity back. api/checkout/route.ts
-- refused a line when the quantity was already too low, but no code path in
-- either repo reduced it after a sale. With track_stock on and one unit left,
-- every buyer passed that check and every buyer was charged — a standing
-- condition, not a race.
--
-- The arithmetic has to happen in the database: supabase-js cannot express
-- "set x = x - n" without reading first, and a read-then-write would reopen as
-- a genuine race what this is meant to close.
--
-- ⚠ ONE OWNER FOR THE NUMBER. From here on the shop decrements stock on the
-- pending→paid transition. If the office ALSO adjusts stock_quantity by hand in
-- the CRM for the same webshop order, the unit is subtracted twice and the shop
-- will report itself out of stock while the shelf is not. Pick one: either the
-- office stops hand-adjusting for webshop orders, or this function is never
-- granted and C2 is solved in the CRM instead.
-- ============================================================================

create or replace function public.decrement_product_stock(p_slug text, p_qty int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_left int;
begin
  if p_slug is null or coalesce(p_qty, 0) <= 0 then
    return null;
  end if;

  /*
   * greatest(...,0) rather than a check constraint: a paid order must never
   * fail here. Hitting zero means the shop oversold before this existed, and
   * the office needs to see a zero, not an exception on a payment that has
   * already gone through.
   *
   * The ::numeric cast is deliberate — the column is read as `number | string`
   * on the TypeScript side (src/lib/shopCatalog.ts), so it may be typed numeric
   * or text depending on when the row was created.
   */
  update public.product_overrides
     set stock_quantity = greatest(coalesce(stock_quantity, 0)::numeric - p_qty, 0)
   where slug = p_slug
     and track_stock is true
  returning stock_quantity::int into v_left;

  -- No row, or the product is untracked: nothing to count, and not an error.
  return v_left;
end $$;

-- Only the shop's service role calls this. anon lost select on this table in
-- 0076 and must not gain a write path to it here.
revoke all on function public.decrement_product_stock(text, int) from public, anon, authenticated;
grant execute on function public.decrement_product_stock(text, int) to service_role;

notify pgrst, 'reload schema';
