// node --experimental-strip-types scripts/check-order-finalize.mjs
//
// Self-check for finalizeOrder — the one part of this fix that must not break.
//
// What is at risk is spending a customer's trust twice: two confirmation
// e-mails, or stock subtracted twice, now that BOTH the Mollie webhook and the
// thank-you page finalise the same order. All of that safety rests on one
// thing — the update staying conditional on status='pending', and nothing
// happening when it matches zero rows. So that is what this asserts.
//
// No mail or Slack stubbing needed: sendMail returns early without
// RESEND_API_KEY (src/lib/email.ts:49) and notifySlackOrder without
// SLACK_ORDERS_WEBHOOK_URL (src/lib/slack.ts:33), so with neither set they make
// no network calls at all. The assert below refuses to run if either is set.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

assert.ok(
  !process.env.RESEND_API_KEY && !process.env.SLACK_ORDERS_WEBHOOK_URL,
  'run with RESEND_API_KEY and SLACK_ORDERS_WEBHOOK_URL unset — this must never send real mail'
);

/*
 * Teach bare Node the "@/..." alias that tsconfig.json maps to ./src.
 *
 * check-fitment.mjs gets away with a plain relative import because fitment.ts
 * only pulls in a type. orderFinalize.ts reaches email.ts, which imports
 * '@/config/site.config' for real, and Node resolves neither the alias nor a
 * missing .ts extension. Doing it here keeps the alias convention intact in the
 * source instead of bending production code to suit a test.
 */
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const rest = specifier.slice(2);
      // An explicit list, not /\.[a-z]+$/ — that matched the ".config" in
      // "@/config/site.config" as an extension and never appended .ts.
      const target = /\.(ts|tsx|mts|js|mjs|jsx|json)$/.test(rest) ? rest : `${rest}.ts`;
      return nextResolve(new URL(`../src/${target}`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { finalizeOrder } = await import('../src/lib/orderFinalize.ts');

const ORDER_ID = 'f0000000-0000-4000-8000-000000000001';
const ORDER_ROW = {
  order_number: 'AS24-26-ABC123',
  name: 'Jan Jansen',
  email: 'jan@example.test',
  phone: null,
  street: 'Teststraat 1',
  postcode: '1234 AB',
  city: 'Amsterdam',
  items: [
    { slug: 'sleutelbehuizing-vw-3-knops', title: 'Behuizing VW 3-knops', quantity: 2, lineTotal: 39.9 },
    { title: 'Bijmaakservice', quantity: 1, lineTotal: 19.95 }, // no slug: must be skipped
  ],
  total_inc: 59.85,
  shipping_cost: 0,
  needs_technician: false,
};

/** Fake Supabase. `rowsMatched` decides whether this caller won the transition. */
function fakeSupabase(rowsMatched) {
  const calls = [];
  return {
    calls,
    from(table) {
      const call = { table, filters: {} };
      const chain = {
        update(values) {
          call.args = values;
          calls.push(call);
          return chain;
        },
        eq(col, val) {
          call.filters[col] = val;
          return chain;
        },
        select: () => Promise.resolve({ data: rowsMatched ? [ORDER_ROW] : [], error: null }),
      };
      return chain;
    },
    rpc(fn, args) {
      calls.push({ fn, args, filters: {} });
      return Promise.resolve({ error: null });
    },
  };
}

// 1. The winner moves the row and decrements only the lines it can identify.
{
  const db = fakeSupabase(true);
  const { moved } = await finalizeOrder(db, { orderId: ORDER_ID, paymentId: 'tr_TESTPAYMENT', next: 'paid' });

  assert.equal(moved, true, 'a matched row must report moved');

  const update = db.calls.find((c) => c.table === 'orders');
  assert.ok(update, 'must update orders');
  assert.equal(
    update.filters.status,
    'pending',
    'THE GUARD: the update must stay conditional on status=pending, or a webhook retry re-sends the confirmation'
  );
  assert.equal(update.filters.id, ORDER_ID, 'must scope the update to one order');
  assert.equal(update.args.status, 'paid');
  assert.ok(update.args.paid_at, 'paid_at must be stamped');

  const rpcs = db.calls.filter((c) => c.fn === 'decrement_product_stock');
  assert.equal(rpcs.length, 1, 'only the line carrying a slug may be decremented');
  assert.deepEqual(rpcs[0].args, { p_slug: 'sleutelbehuizing-vw-3-knops', p_qty: 2 });
}

// 2. The loser does nothing. This is what makes the thank-you page and the
//    webhook safe to both run, and a page refresh harmless.
{
  const db = fakeSupabase(false);
  const { moved } = await finalizeOrder(db, { orderId: ORDER_ID, paymentId: 'tr_TESTPAYMENT', next: 'paid' });

  assert.equal(moved, false, 'zero matched rows must report not-moved');
  assert.equal(
    db.calls.filter((c) => c.fn).length,
    0,
    'no stock write when the other caller had already moved the row'
  );
}

// 3. A cancellation moves the row but must never decrement stock.
{
  const db = fakeSupabase(true);
  const { moved } = await finalizeOrder(db, { orderId: ORDER_ID, paymentId: 'tr_TESTPAYMENT', next: 'cancelled' });

  assert.equal(moved, false, 'only a paid transition counts as moved');
  assert.equal(db.calls.filter((c) => c.fn).length, 0, 'a cancelled order must not touch stock');
}

// 4. paid_at only on payment, and a null paymentId never clears a stored one.
{
  const db = fakeSupabase(true);
  await finalizeOrder(db, { orderId: ORDER_ID, paymentId: null, next: 'cancelled' });
  const update = db.calls.find((c) => c.table === 'orders');
  assert.equal(update.args.paid_at, null, 'a cancelled order has no paid_at');
  assert.ok(!('mollie_payment_id' in update.args), 'a null paymentId must not overwrite a stored one');
}

console.log('order-finalize ok — transition guarded, idempotent, stock once, cancellations inert');
