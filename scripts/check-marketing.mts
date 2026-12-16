/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck — a Node script (node:module hooks, .ts imports the app's tsconfig does not model); run, not compiled.
// node scripts/check-marketing.mts      (Node 24+)
//
// Self-check for e-mail marketing (src/lib/marketing/*): double opt-in at both
// doors, the signed links, the suppression list, every flow's stop conditions,
// the on/off switch, the webhook and the cron. A fake database and a fake mailer
// only: fetch is replaced by a function that throws.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appImports } from './marketing-hooks.mjs';

assert.ok(!process.env.RESEND_API_KEY, 'run with RESEND_API_KEY unset: this must never be able to send real mail');
globalThis.fetch = () => { throw new Error('check-marketing must not make network calls'); };

const SECRET = 'check-secret-0123456789abcdef';
Object.assign(process.env, { MARKETING_LINK_SECRET: SECRET, REVIEW_SECRET: 'review-secret-0123456789', RESEND_API_KEY: 'fake, sendMail is replaced', NEXT_PUBLIC_SITE_URL: 'https://shop.test' });
delete process.env.SHOP_COUPON;

const mails = [];
globalThis.__sendMail = async (m) => { mails.push(m); return `msg_${mails.length}`; };
appImports({
  '@/lib/reviews': 'export const reviewsDb = () => globalThis.__db ?? null;',
  '@/lib/email': 'export const sendMail = (m) => globalThis.__sendMail(m);',
  '@/lib/rateLimit': 'export const rateLimitConfigured = true; export const getClientIp = () => "203.0.113.1"; export const rateLimit = async (key, limit) => ({ ok: !(globalThis.__limited ?? (() => false))(key, limit) });',
});

const consent = await import('../src/lib/marketing/consent.ts');
const confirm = await import('../src/lib/marketing/confirmToken.ts');
const tok = await import('../src/lib/marketing/unsubscribeToken.ts');
const flows = await import('../src/lib/marketing/flows.ts');
const runner = await import('../src/lib/marketing/runner.ts');
const svix = await import('../src/lib/marketing/svix.ts');
const store = await import('../src/lib/marketing/store.ts');
const doi = await import('../src/lib/marketing/doubleOptIn.ts');
const coupon = await import('../src/lib/coupon.ts');
const couponCode = await import('../src/lib/couponCode.ts');
const korting = await import('../src/app/api/korting/route.ts');
const cron = await import('../cron.mjs');

let passed = 0;
const failures: string[] = [];
async function check(name: string, fn: () => unknown | Promise<unknown>) {
  const log = console.error;
  console.error = () => {}; // refusals log on purpose
  mails.length = 0;
  globalThis.__limited = undefined;
  try {
    await fn();
    passed += 1;
  } catch (e) {
    failures.push(`${name}: ${(e as Error).message.split('\n').slice(0, 4).join(' ')}`);
  } finally {
    console.error = log;
  }
}
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/* ── fixtures ─────────────────────────────────────────────────────────── */

const NOW = new Date('2026-11-12T09:00:00Z');
const DAY = 86400000;
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const uid = (kind, n) => `${kind}-${id(n)}`;
const KEY = { slug: 'k', title: 'Funkschlüssel geeignet für Volkswagen', quantity: 1 };
const HOUSING = { slug: 'h', title: 'Schlüsselgehäuse geeignet für Opel', quantity: 1 };
const CELL = { slug: 'b', title: 'Knopfzelle', quantity: 1 };
const categoryOf = (s: string) => ({ k: 'afstandsbedieningen', h: 'behuizingen', b: 'batterijen', n: 'sleutels-zonder-chip' })[s] ?? null;
const opts = (over = {}) => ({ categoryOf, linkSecret: SECRET, couponCode: () => 'CODE1', reviewUrl: (o) => `https://shop.test/review/${o}/t`, resumeUrl: (o) => `https://shop.test/bestellung/${o}/t/fortsetzen`, ...over });

const order = (over = {}) => ({
  id: id(1), order_number: 'SF-26-TEST01', status: 'delivered', email: 'anna@example.com', name: 'Anna Schmidt',
  items: [CELL], created_at: '2026-11-01T10:00:00Z', paid_at: '2026-11-01T10:00:00Z',
  shipped_at: '2026-11-03T10:00:00Z', delivered_at: '2026-11-05T10:00:00Z', return_requested_at: null,
  consent_marketing: true, consent_requested_at: '2026-11-01T10:00:00Z', consent_at: '2026-11-01T11:00:00Z', ...over,
});
const lead = (over = {}) => ({
  id: id(101), email: 'peter@example.com', source: coupon.COUPON_SOURCE,
  consent_marketing: true, consent_requested_at: '2026-11-09T07:00:00Z', consent_at: '2026-11-09T08:00:00Z', ...over,
});
/** Asked for, not confirmed: what a row looks like between the form and the click. */
const PENDING = { consent_marketing: false, consent_at: null };
const snap = (over = {}) => ({ now: NOW, orders: [], leads: [], reviewedOrderIds: [], suppressions: [], sends: [], ...over });
const plan = (s, o = {}) => flows.planMarketing(snap(s), opts(o));
const decision = (s, flow, o = {}) => plan(s, o).find((d) => d.flow === flow);
const sentTo = (decisions) => decisions.filter((d) => d.status === 'send').map((d) => d.email);
const off = (reason, email = 'anna@example.com') => ({ suppressions: [{ email, reason, created_at: '2026-01-01T00:00:00Z' }] });

/** PostgREST in memory, as far as the marketing code uses it. Writing an unknown column fails when `columns` is given. */
function fakeDb(tables, { fail = {}, columns = {} } = {}) {
  const writes = [];
  let next = 900;
  const from = (table) => {
    const filters = [];
    const run = { op: 'select', values: null, range: null, conflict: null };
    const rows = () => (tables[table] ??= []);
    const exec = () => {
      if (fail[table]) return { data: null, error: { code: fail[table] } };
      const unknown = columns[table] && [run.values].flat().filter(Boolean).flatMap(Object.keys).find((c) => !columns[table].includes(c));
      if (unknown) return { data: null, error: { code: 'PGRST204' } };
      if (run.op === 'insert' || run.op === 'upsert') {
        const added = [];
        for (const v of run.values) {
          if (run.conflict && rows().some((r) => r[run.conflict] === v[run.conflict])) continue;
          const row = { id: id(next++), consent_marketing: false, ...v };
          rows().push(row); added.push(row); writes.push({ table, op: run.op, values: v });
        }
        return { data: added, error: null };
      }
      let hit = rows().filter((r) => filters.every((f) => f(r)));
      if (run.op === 'update') for (const r of hit) { Object.assign(r, run.values); writes.push({ table, op: 'update', id: r.id, values: run.values }); }
      if (run.range) hit = hit.slice(run.range[0], run.range[1] + 1);
      return { data: hit.map((r) => ({ ...r })), error: null };
    };
    const one = () => { const r = exec(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); };
    const api = {
      select: () => api, order: () => api, limit: () => api,
      range: (a, b) => ((run.range = [a, b]), api),
      eq: (c, v) => (filters.push((r) => r[c] === v), api),
      gte: (c, v) => (filters.push((r) => Date.parse(r[c]) >= Date.parse(v)), api),
      in: (c, v) => (filters.push((r) => v.includes(r[c])), api),
      ilike: (c, p) => (filters.push((r) => String(r[c]).toLowerCase() === p.replace(/\\(.)/g, '$1').toLowerCase()), api),
      update: (v) => ((run.op = 'update'), (run.values = v), api),
      insert: (v) => ((run.op = 'insert'), (run.values = v), api),
      upsert: (v, o) => ((run.op = 'upsert'), (run.values = v), (run.conflict = o.onConflict), api),
      single: one, maybeSingle: one,
      then: (ok, bad) => Promise.resolve(exec()).then(ok, bad),
    };
    return api;
  };
  return { from, writes, tables };
}
const withDb = (tables, o) => (globalThis.__db = fakeDb({ orders: [], leads: [], marketing_suppressions: [], ...tables }, o));
const ask = (email, extra = {}) => korting.POST(new Request('https://shop.test/api/korting', { method: 'POST', headers: { 'cf-connecting-ip': '198.51.100.7', 'x-forwarded-for': '6.6.6.6' }, body: JSON.stringify({ email, ...extra }) }));
/** The link in the confirmation mail, taken apart. */
const linkIn = (mail) => mail.text.match(/https:\/\/shop\.test\/anmeldung-bestaetigen\/(\S+)\/(\S+)/).slice(1);

/* ── 1. asking for consent ────────────────────────────────────────────── */

await check('consent: only a literal true from the checkout counts', () => {
  for (const v of [undefined, null, false, 'on', 'true', 'yes', 1, {}, []]) assert.equal(consent.marketingConsentGiven(v), false, String(v));
  assert.equal(consent.marketingConsentGiven(true), true);
});
await check('consent: a request is pending, whatever was there before; the confirmation has its own time and IP', () => {
  const asked = consent.consentRequest('v', '2a02:a420::1', NOW);
  assert.deepEqual(asked, { consent_marketing: false, consent_at: null, consent_ip: null, consent_requested_at: NOW.toISOString(), consent_requested_ip: '2a02:a420::1', consent_text_version: 'v' });
  assert.equal(consent.consentConfirmed(asked), false);
  assert.equal(consent.consentConfirmed({ ...asked, ...consent.consentConfirmation('1.2.3.4', NOW) }), true);
  assert.equal(consent.consentRequest('v', 'unknown', NOW).consent_requested_ip, null, 'a non-IP never reaches the inet column');
  assert.equal(consent.proofIp(new Headers({ 'cf-connecting-ip': '198.51.100.7', 'x-forwarded-for': '6.6.6.6' })), '198.51.100.7');
});
await check('consent: the checkout box is unticked, optional, shows the versioned wording and links the privacy policy', () => {
  const form = src('src/components/webshop/CheckoutForm.tsx');
  const input = form.match(/<input[^>]*name="marketingConsent"[^>]*>/)?.[0] ?? '';
  assert.ok(input);
  assert.doesNotMatch(input, /checked|required/i);
  assert.match(form, /\{MARKETING_CONSENT_TEXT\}.*privacybeleid/);
  assert.match(consent.MARKETING_CONSENT_TEXT, /Werbung per E-Mail.*Bestätigungs-E-Mail.*freiwillig.*widerrufbar/);
});
await check('coupon form: says what the code is given for, that it can be revoked, and that a confirmation comes first', () => {
  assert.match(coupon.COUPON_CONSENT_TEXT, /Rabattcode über 5 € ist unsere Gegenleistung für Ihre Einwilligung.*Werbung per E-Mail.*zuerst eine Bestätigungs-E-Mail.*jederzeit widerrufen/);
  assert.match(src('src/components/webshop/CouponSignup.tsx'), /\{COUPON_CONSENT_TEXT\}.*privacybeleid/);
});
await check('checkout route: the request runs after the answer and only for a ticked box', () => {
  const route = src('src/app/api/checkout/route.ts');
  assert.match(route, /if \(marketingConsentGiven\(body\.marketingConsent\)\)/);
  assert.match(route, /after\(\(\) => requestOrderConsent\(/);
  assert.doesNotMatch(route, /consent_marketing|await requestOrderConsent/);
});

/* ── 2. the confirmation link ─────────────────────────────────────────── */

const refO = { kind: 'o', id: id(1) };
await check('confirm token: valid for its own address and record, for seven days', () => {
  const t = confirm.confirmToken(SECRET, refO, 'Anna@example.com', NOW.getTime());
  const state = (ref, email, token = t, at = NOW.getTime(), secret = SECRET) => confirm.confirmTokenState(secret, ref, email, token, at);
  assert.equal(state(refO, ' anna@Example.com'), 'ok');
  assert.equal(state(refO, 'bob@example.com'), 'invalid', 'another address');
  assert.equal(state({ kind: 'o', id: id(2) }, 'anna@example.com'), 'invalid', 'another order');
  assert.equal(state({ kind: 'l', id: id(1) }, 'anna@example.com'), 'invalid', 'a lead with the same id');
  assert.equal(state(refO, 'anna@example.com', t, NOW.getTime(), 'another-secret-0123456789'), 'invalid');
  assert.equal(state(refO, 'anna@example.com', t, NOW.getTime() + 6.9 * DAY), 'ok');
  assert.equal(state(refO, 'anna@example.com', t, NOW.getTime() + 7.1 * DAY), 'expired');
  const later = `${(parseInt(t.split('-')[0], 36) + 99999).toString(36)}-${t.split('-').slice(1).join('-')}`;
  assert.equal(state(refO, 'anna@example.com', later), 'invalid', 'the expiry cannot be moved');
  for (const bad of ['', undefined, null, 1, t.slice(0, -1), `${t}x`]) assert.equal(confirm.confirmTokenState(SECRET, refO, 'anna@example.com', bad, NOW.getTime()), 'invalid', String(bad));
  assert.equal(confirm.confirmToken('', refO, 'anna@example.com'), null);
});
await check('confirm token and unsubscribe token are not interchangeable', () => {
  const unsub = tok.unsubscribeToken(SECRET, refO, 'anna@example.com');
  const conf = confirm.confirmToken(SECRET, refO, 'anna@example.com');
  assert.equal(confirm.confirmTokenState(SECRET, refO, 'anna@example.com', unsub), 'invalid');
  assert.equal(confirm.confirmTokenState(SECRET, refO, 'anna@example.com', conf.replace(/-.*/, `-${unsub}`)), 'invalid');
  assert.equal(tok.unsubscribeTokenValid(SECRET, refO, 'anna@example.com', conf), false);
  assert.equal(tok.unsubscribeTokenValid(SECRET, refO, 'anna@example.com', conf.slice(conf.indexOf('-') + 1)), false);
});
await check('confirm page: opening the link (GET) reads and changes nothing; only the form action confirms', () => {
  const page = src('src/app/toestemming/[ref]/[token]/page.tsx');
  assert.doesNotMatch(page.replace(/\/\*[\s\S]*?\*\//g, ''), /confirmConsent|confirmAction|reviewsDb|doubleOptIn|actions'/);
  assert.match(page, /index: false/);
  const ui = src('src/app/toestemming/ConfirmConsent.tsx');
  assert.match(ui, /<form action=\{formAction\}/);
  assert.doesNotMatch(ui, /useEffect|requestSubmit|\.submit\(|startTransition/, 'nothing presses the button by itself');
  assert.match(src('src/app/toestemming/actions.ts'), /^'use server'/);
});

/* ── 3. the discount form, end to end ─────────────────────────────────── */

await check('coupon: the form mails a neutral confirmation and no code; the row is pending', async () => {
  const db = withDb({});
  const res = await ask('Anna@example.com');
  assert.deepEqual([res.status, await res.json()], [200, { ok: true }]);
  assert.equal(mails.length, 1);
  const code = couponCode.couponCode('anna@example.com');
  assert.ok(code);
  const m = mails[0];
  assert.equal(m.to, 'anna@example.com');
  for (const part of [m.subject, m.text, m.html]) {
    assert.ok(!part.includes(code), 'no code before the confirmation');
    assert.doesNotMatch(part, /utm_|5 ?€|5,00|€ ?5|Angebot|Katalog|jetzt/i, 'nothing that advertises');
  }
  assert.match(m.subject, /Bitte bestätigen Sie/);
  assert.match(m.text, /KvK-Nr\. \d+ · USt-IdNr\. NL/);
  const row = db.tables.leads[0];
  assert.equal(row.consent_marketing, false);
  assert.equal(row.consent_at, null);
  assert.equal(row.consent_requested_ip, '198.51.100.7', 'not the address the visitor can make up');
  assert.equal(row.consent_text_version, 'shop-kupon-de-v2');
});
await check('coupon: the button confirms once, stores its own proof, and only then the code goes out', async () => {
  const db = withDb({});
  await ask('anna@example.com');
  const [ref, token] = linkIn(mails[0]);
  const r = await doi.confirmConsent(ref, token, '198.51.100.9');
  const code = couponCode.couponCode('anna@example.com');
  assert.deepEqual(r, { ok: true, email: 'a***@example.com', code, mailed: true });
  const row = db.tables.leads[0];
  assert.equal(row.consent_marketing, true);
  assert.equal(row.consent_ip, '198.51.100.9');
  assert.equal(row.consent_requested_ip, '198.51.100.7');
  assert.ok(row.consent_at && row.consent_requested_at);
  assert.equal(mails.length, 2);
  assert.ok(mails[1].text.includes(code));
  assert.match(mails[1].text, /https:\/\/shop\.test\/abmelden\/l-/);
  assert.match(mails[1].headers['List-Unsubscribe'], /^<https:\/\/shop\.test\/api\/afmelden\/l-/);
  const first = { ...row };
  const again = await doi.confirmConsent(ref, token, '198.51.100.99');
  assert.equal(again.code, code, 'a second press shows it again');
  assert.equal(mails.length, 2, 'but mails nothing');
  assert.deepEqual(db.tables.leads[0], first, 'and leaves the proof alone');
  await ask('anna@example.com');
  assert.ok(mails[2].text.includes(code), 'a confirmed address that asks again gets the code');
  assert.deepEqual(db.tables.leads[0], first);
});
await check('coupon: the answer is the same for a new, a confirmed and an unsubscribed address, and never holds the code', async () => {
  const answers = [];
  for (const tables of [{}, { leads: [lead({ email: 'anna@example.com' })] }, { marketing_suppressions: [{ email: 'anna@example.com', reason: 'unsubscribed' }] }]) {
    const db = withDb(tables);
    mails.length = 0;
    const res = await ask('anna@example.com');
    answers.push(`${res.status} ${await res.text()}`);
    if (tables.marketing_suppressions) assert.equal(mails.length + db.writes.length, 0, 'unsubscribed: no mail, nothing stored');
  }
  assert.deepEqual(answers, ['200 {"ok":true}', '200 {"ok":true}', '200 {"ok":true}']);
});
await check('coupon: a contact with the flag but without a confirmed request has to confirm like anyone else', async () => {
  const db = withDb({ leads: [lead({ email: 'anna@example.com', consent_requested_at: null })] });
  await ask('anna@example.com');
  assert.equal(linkIn(mails[0]).length, 2);
  assert.equal(consent.consentConfirmed(db.tables.leads[0]), false);
});
await check('coupon: honeypot, limits, an unreadable suppression list, missing columns: no mail', async () => {
  const db = withDb({});
  assert.equal((await ask('anna@example.com', { company: 'x' })).status, 200);
  globalThis.__limited = (key) => key.startsWith('korting:');
  assert.equal((await ask('anna@example.com')).status, 429);
  globalThis.__limited = (key) => key.startsWith('korting-mail:');
  assert.equal((await ask('anna@example.com')).status, 429);
  globalThis.__limited = undefined;
  assert.equal((await ask('not an address')).status, 400);
  assert.equal(db.writes.length, 0);
  withDb({}, { fail: { marketing_suppressions: '42P01' } });
  assert.equal((await ask('anna@example.com')).status, 503);
  withDb({}, { columns: { leads: ['brand', 'service', 'email', 'source', 'status', 'consent_marketing', 'consent_at', 'consent_ip', 'consent_text_version'] } });
  assert.equal((await ask('anna@example.com')).status, 503, 'before 0086 has run');
  assert.equal(mails.length, 0);
});
await check('coupon switch: on when configured, SHOP_COUPON=0 is off everywhere, a missing secret too', async () => {
  withDb({});
  assert.equal(couponCode.couponReady(), true);
  process.env.SHOP_COUPON = '0';
  assert.equal(couponCode.couponReady(), false);
  assert.equal(couponCode.couponCode('anna@example.com'), null);
  assert.equal((await ask('anna@example.com')).status, 503);
  delete process.env.SHOP_COUPON;
  for (const name of ['MARKETING_LINK_SECRET', 'RESEND_API_KEY', 'REVIEW_SECRET']) {
    const keep = process.env[name];
    delete process.env[name];
    assert.equal(couponCode.couponReady(), false, name);
    process.env[name] = keep;
  }
});

/* ── 4. confirming: what is refused ───────────────────────────────────── */

await check('confirm: not with a foreign, forged or expired link, not for a row nobody asked on', async () => {
  const pendingO = (n, email) => ({ id: id(n), email, consent_requested_at: NOW.toISOString(), ...PENDING });
  const db = withDb({ orders: [pendingO(1, 'anna@example.com'), pendingO(2, 'bob@example.com'), { ...pendingO(3, 'eva@example.com'), consent_requested_at: null }] });
  const annas = confirm.confirmToken(SECRET, refO, 'anna@example.com');
  for (const [ref, token] of [[uid('o', 2), annas], [uid('l', 1), annas], [uid('o', 1), tok.unsubscribeToken(SECRET, refO, 'anna@example.com')], ['o-x', annas], [uid('o', 9), annas], [uid('o', 3), confirm.confirmToken(SECRET, { kind: 'o', id: id(3) }, 'eva@example.com')]]) {
    assert.deepEqual(await doi.confirmConsent(ref, token, null), { ok: false, reason: 'invalid' }, ref);
  }
  assert.deepEqual(await doi.confirmConsent(uid('o', 1), confirm.confirmToken(SECRET, refO, 'anna@example.com', Date.now() - 8 * DAY), null), { ok: false, reason: 'expired' });
  assert.equal(db.writes.length, 0);
  assert.equal((await doi.confirmConsent(uid('o', 1), annas, null)).ok, true, 'the genuine one works');
});
await check('confirm: an address that unsubscribed stays off, also with a link from before', async () => {
  const db = withDb({ orders: [{ id: id(1), email: 'anna@example.com', consent_requested_at: NOW.toISOString(), ...PENDING }], marketing_suppressions: [{ email: 'anna@example.com', reason: 'unsubscribed' }] });
  assert.deepEqual(await doi.confirmConsent(uid('o', 1), confirm.confirmToken(SECRET, refO, 'anna@example.com'), null), { ok: false, reason: 'suppressed' });
  assert.equal(db.writes.length, 0);
});
await check('confirm: offer switched off in the meantime: no code, so no consent is recorded either', async () => {
  const db = withDb({ leads: [lead(PENDING)] });
  process.env.SHOP_COUPON = '0';
  const r = await doi.confirmConsent(uid('l', 101), confirm.confirmToken(SECRET, { kind: 'l', id: id(101) }, 'peter@example.com'), null);
  delete process.env.SHOP_COUPON;
  assert.equal(r.ok, false);
  assert.equal(db.writes.length, 0);
});

/* ── 5. the box in the checkout ───────────────────────────────────────── */

await check('checkout: stores the request as pending and mails the link; the click confirms, without a code', async () => {
  const db = withDb({ orders: [{ id: id(1), email: 'anna@example.com', consent_marketing: false }] });
  await doi.requestOrderConsent(id(1), 'anna@example.com', '198.51.100.7');
  assert.equal(db.tables.orders[0].consent_marketing, false);
  assert.equal(db.tables.orders[0].consent_text_version, 'shop-checkout-de-v1');
  const [ref, token] = linkIn(mails[0]);
  assert.equal(ref, uid('o', 1));
  assert.deepEqual(await doi.confirmConsent(ref, token, null), { ok: true, email: 'a***@example.com', code: null, mailed: false });
  assert.equal(db.tables.orders[0].consent_marketing, true);
  assert.equal(mails.length, 1);
});
await check('checkout: whatever fails, it never throws and mails nothing', async () => {
  const orders = [{ id: id(1), email: 'anna@example.com' }];
  withDb({ orders }, { columns: { orders: ['id', 'email'] } }); // before 0086
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  withDb({ orders, ...{ marketing_suppressions: [{ email: 'anna@example.com', reason: 'bounced' }] } });
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  withDb({ orders }, { fail: { marketing_suppressions: '42P01' } });
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  globalThis.__db = { from: () => { throw new Error('down'); } };
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  globalThis.__db = null;
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  withDb({ orders });
  globalThis.__limited = () => true;
  await doi.requestOrderConsent(id(1), 'anna@example.com', null);
  assert.equal(mails.length, 0);
});

/* ── 6. unsubscribing ─────────────────────────────────────────────────── */

await check('unsubscribe link: only for its own address and record; the URL carries no address', () => {
  const t = tok.unsubscribeToken(SECRET, refO, 'anna@example.com');
  assert.ok(tok.unsubscribeTokenValid(SECRET, refO, ' Anna@Example.com', t));
  assert.equal(tok.unsubscribeTokenValid(SECRET, refO, 'bob@example.com', t), false);
  assert.equal(tok.unsubscribeTokenValid(SECRET, { kind: 'l', id: id(1) }, 'anna@example.com', t), false);
  for (const bad of ['', 'o-', `x-${id(1)}`, 'o-123', `o-${id(1)}/../x`]) assert.equal(tok.parseRef(bad), null, bad);
  const d = decision({ orders: [order()] }, 'review_request');
  assert.match(d.mail.unsubscribeUrl, new RegExp(`^https://shop\\.test/abmelden/o-${id(1)}/[A-Za-z0-9_-]{32}$`));
});
for (const [kind, n] of [['o', 1], ['l', 101]]) {
  await check(`unsubscribe() from ${kind === 'o' ? 'an order' : 'a lead'}: the address is off everywhere, look-alikes are not`, async () => {
    const db = withDb({
      orders: [{ id: id(1), email: 'An_na@Example.com', consent_marketing: true }, { id: id(3), email: 'anxna@example.com', consent_marketing: true }],
      leads: [{ id: id(101), email: 'an_na@example.com', consent_marketing: true }],
    });
    const t = tok.unsubscribeToken(SECRET, { kind, id: id(n) }, 'an_na@example.com');
    assert.deepEqual(await store.unsubscribe(uid(kind, n), t), { ok: true, email: 'an_na@example.com', stored: true });
    assert.deepEqual(db.tables.marketing_suppressions.map((s) => [s.email, s.reason]), [['an_na@example.com', 'unsubscribed']]);
    assert.deepEqual(db.tables.orders.map((o) => o.consent_marketing), [false, true]);
    assert.equal(db.tables.leads[0].consent_marketing, false);
    assert.equal((await store.unsubscribe(uid(kind, n), t)).ok, true, 'twice is harmless');
    assert.deepEqual(await store.unsubscribe(uid('o', 3), t), { ok: false }, 'not for somebody else');
  });
}
await check('unsubscribe(): a complaint is never downgraded', async () => {
  const db = withDb({ orders: [{ id: id(1), email: 'anna@example.com' }], marketing_suppressions: [{ email: 'anna@example.com', reason: 'complained' }] });
  await store.unsubscribe(uid('o', 1), tok.unsubscribeToken(SECRET, refO, 'anna@example.com'));
  assert.deepEqual(db.tables.marketing_suppressions.map((s) => s.reason), ['complained']);
});

/* ── 7. the planner: rules every flow shares ──────────────────────────── */

const everyDay = (s, fn) => { for (let d = 0; d < 400; d += 1) fn(flows.planMarketing(snap({ ...s, now: new Date(Date.parse('2026-11-01T09:00:00Z') + d * DAY) }), opts()), d); };
const LINES = [{ ...KEY, service: 'product_only' }, { ...HOUSING, service: 'product_only' }];
for (const [name, c] of [
  ['never asked', { ...PENDING, consent_requested_at: null }],
  ['asked, not confirmed', PENDING],
  ['flag set without a request (import, by hand, single opt-in)', { consent_requested_at: null }],
  ['flag set without a confirmation date', { consent_at: null }],
  ['no columns at all (before 0086)', { consent_marketing: undefined, consent_requested_at: undefined, consent_at: undefined }],
]) {
  await check(`consent: ${name}: no mail from any flow on any day`, () => {
    const pendingOrder = order({ id: id(2), status: 'pending', payment: { status: 'open', method: null }, items: LINES, ...c });
    everyDay({ orders: [order({ items: LINES, ...c }), pendingOrder], leads: [lead(c)] }, (ds, d) => assert.deepEqual(sentTo(ds), [], `day ${d}`));
    assert.equal(decision({ orders: [order(c)] }, 'review_request').reason, 'no_consent');
  });
}
for (const reason of ['unsubscribed', 'complained', 'bounced']) {
  await check(`suppression (${reason}): no mail from any flow on any day, whatever the case of the address`, () => {
    const s = { orders: [order({ email: 'Anna@Example.COM', items: LINES })], leads: [lead({ email: ' ANNA@example.com ' })], ...off(reason) };
    everyDay(s, (ds, d) => assert.deepEqual(sentTo(ds), [], `day ${d}`));
    assert.equal(decision(s, 'review_request').reason, reason);
  });
}
await check('frequency: never two mails to one address within 14 days, over a whole year, every flow once', () => {
  const sends = [];
  const o = order({ items: LINES });
  const l = lead({ email: 'anna@example.com', consent_at: '2026-11-20T08:00:00Z', consent_requested_at: '2026-11-20T07:00:00Z' });
  everyDay({ orders: [o], leads: [l], sends }, (ds, d) => {
    for (const x of ds.filter((y) => y.status === 'send')) sends.push({ flow: x.flow, ref: x.ref, email: x.email, sent_at: new Date(Date.parse('2026-11-01T09:00:00Z') + d * DAY).toISOString() });
  });
  const times = sends.map((x) => Date.parse(x.sent_at));
  for (let i = 1; i < times.length; i += 1) assert.ok(times[i] - times[i - 1] >= 14 * DAY, sends[i].flow);
  assert.equal(new Set(sends.map((x) => x.flow)).size, sends.length, 'once each');
  assert.deepEqual(sends.map((x) => x.flow), ['program_help', 'review_request', 'spare_key', 'battery']);
});
await check('daily cap: 25 a day, counting what went out today', () => {
  const many = Array.from({ length: 40 }, (_, i) => order({ id: id(1000 + i), email: `c${i}@example.com` }));
  assert.equal(sentTo(plan({ orders: many })).length, 25);
  const today = Array.from({ length: 20 }, (_, i) => ({ flow: 'review_request', ref: uid('o', 5000 + i), email: `x${i}@example.com`, sent_at: '2026-11-12T08:00:00Z' }));
  assert.equal(sentTo(plan({ orders: many, sends: today })).length, 5);
});
await check('no unsubscribe secret, or a bad address: no mail', () => {
  assert.equal(decision({ orders: [order()] }, 'review_request', { linkSecret: '' }).reason, 'no_unsubscribe_link');
  assert.equal(decision({ orders: [order({ email: 'not-an-address' })] }, 'review_request').reason, 'no_valid_email');
});

/* ── 8. the flows ─────────────────────────────────────────────────────── */

const at = (iso, o, flow) => flows.planMarketing(snap({ now: new Date(iso), orders: [o] }), opts()).find((d) => d.flow === flow);
await check('review_request: 6 days after arrival, 14-day window; only once it left', () => {
  assert.equal(at('2026-11-11T09:00:00Z', order(), 'review_request').reason, 'due_2026-11-11');
  assert.equal(at('2026-11-11T10:00:00Z', order(), 'review_request').status, 'send');
  assert.equal(at('2026-11-26T09:00:00Z', order(), 'review_request').reason, 'window_passed');
  assert.equal(at('2026-11-12T10:00:00Z', order({ delivered_at: null }), 'review_request').status, 'send', 'shipped + 3 + 6');
  assert.equal(decision({ orders: [order({ shipped_at: null, delivered_at: null, status: 'paid' })] }, 'review_request'), undefined);
  for (const [reason, s, o] of [
    ['already_reviewed', { reviewedOrderIds: [id(1)] }, {}], ['return_or_refund', {}, { return_requested_at: '2026-11-07T00:00:00Z' }],
    ['order_refunded', {}, { status: 'refunded' }], ['order_cancelled', {}, { status: 'cancelled' }],
  ]) assert.equal(decision({ orders: [order(o)], ...s }, 'review_request').reason, reason);
  assert.equal(decision({ orders: [order()] }, 'review_request', { reviewUrl: () => null }).reason, 'no_review_link');
});
const unpaid = (over = {}) => order({ status: 'pending', items: [KEY], paid_at: null, shipped_at: null, delivered_at: null, created_at: '2026-11-12T06:00:00Z', payment: { status: 'open', method: null }, ...over });
await check('abandoned_checkout: 2 hours after an order that is still pending, 3-day window, with the resume link', () => {
  const d = decision({ orders: [unpaid()] }, 'abandoned_checkout');
  assert.equal(d.status, 'send');
  assert.match(d.mail.text, /\/fortsetzen/);
  assert.match(decision({ orders: [unpaid({ created_at: '2026-11-12T08:00:00Z' })] }, 'abandoned_checkout').reason, /^due_/);
  assert.equal(decision({ orders: [unpaid({ created_at: '2026-11-08T06:00:00Z' })] }, 'abandoned_checkout').reason, 'window_passed');
  assert.equal(decision({ orders: [unpaid({ status: 'cancelled' })] }, 'abandoned_checkout'), undefined, 'only pending orders');
  assert.equal(decision({ orders: [unpaid({ items: [] })] }, 'abandoned_checkout').reason, 'no_lines');
  assert.equal(decision({ orders: [unpaid()] }, 'abandoned_checkout', { resumeUrl: () => null }).reason, 'no_resume_link');
  const paidAfter = order({ id: id(2), status: 'paid', created_at: '2026-11-12T06:30:00Z', consent_marketing: false });
  assert.equal(decision({ orders: [unpaid(), paidAfter] }, 'abandoned_checkout').reason, 'bought_again');
});
await check('abandoned_checkout: nobody whose money may be on its way is told to pay', () => {
  for (const [payment, reason] of [
    [undefined, 'payment_unknown'], [null, 'payment_unknown'], [{ status: 'open', method: 'banktransfer' }, 'awaiting_transfer'],
    [{ status: 'pending', method: 'paypal' }, 'payment_in_progress'], [{ status: 'paid', method: 'paypal' }, 'payment_in_progress'], [{ status: 'authorized', method: 'klarna' }, 'payment_in_progress'],
  ]) assert.equal(decision({ orders: [unpaid({ payment })] }, 'abandoned_checkout').reason, reason);
});
await check('program_help: 3 days after a chip key or housing arrived without our service; the guides exist', () => {
  const o = (line, over = {}) => order({ items: [{ service: 'product_only', ...line }], delivered_at: '2026-11-08T10:00:00Z', ...over });
  const key = decision({ orders: [o(KEY)] }, 'program_help');
  assert.match(key.mail.text, new RegExp(`https://shop\\.test/ratgeber/${flows.GUIDES.key}`));
  assert.match(decision({ orders: [o(HOUSING)] }, 'program_help').mail.text, new RegExp(`/ratgeber/${flows.GUIDES.housing}`));
  const guides = src('src/content/de/advies.ts');
  for (const g of Object.values(flows.GUIDES)) assert.ok(guides.includes(`'${g}'`), g);
  assert.equal(decision({ orders: [o({ ...KEY, service: 'cut_only' })] }, 'program_help'), undefined, 'we did work on it');
  assert.equal(decision({ orders: [o({ ...KEY, service: undefined })] }, 'program_help'), undefined);
  assert.equal(decision({ orders: [o({ slug: 'n', title: 'ohne Chip' })] }, 'program_help'), undefined, 'nothing to program');
});
const oldKey = (over = {}) => order({ items: [KEY], delivered_at: '2026-10-10T10:00:00Z', shipped_at: '2026-10-08T10:00:00Z', created_at: '2026-10-06T10:00:00Z', ...over });
await check('spare_key: 30 days after a key; stops when bought again; links a German path', () => {
  const d = decision({ orders: [oldKey()] }, 'spare_key');
  assert.equal(d.status, 'send');
  assert.doesNotMatch(d.mail.text, /\/categorie\/|afstandsbedieningen/);
  assert.equal(decision({ orders: [oldKey({ items: [HOUSING] })] }, 'spare_key'), undefined);
  const again = order({ id: id(2), email: 'ANNA@example.com', status: 'paid', created_at: '2026-10-20T10:00:00Z', consent_marketing: false, shipped_at: null, delivered_at: null });
  assert.equal(decision({ orders: [oldKey(), again] }, 'spare_key').reason, 'bought_again');
  assert.equal(decision({ orders: [oldKey(), { ...again, status: 'cancelled' }] }, 'spare_key').status, 'send');
});
const oldHousing = (over = {}) => order({ items: [HOUSING], created_at: '2025-12-10T10:00:00Z', shipped_at: '2025-12-12T10:00:00Z', delivered_at: '2025-12-15T10:00:00Z', ...over });
await check('battery: 330 days after a housing; stops when bought again', () => {
  assert.equal(decision({ orders: [oldHousing()] }, 'battery').status, 'send');
  assert.equal(decision({ orders: [oldHousing(), order({ id: id(2), created_at: '2026-05-01T10:00:00Z', consent_marketing: false })] }, 'battery').reason, 'bought_again');
});
await check('coupon_reminder: 3 days after the confirmation, once; not when used, bought since, or the offer is off', () => {
  const d = decision({ leads: [lead()] }, 'coupon_reminder');
  assert.equal(d.status, 'send');
  assert.ok(d.mail.text.includes('CODE1'));
  assert.match(decision({ leads: [lead({ consent_at: '2026-11-11T08:00:00Z' })] }, 'coupon_reminder').reason, /^due_/);
  assert.equal(decision({ leads: [lead({ consent_at: '2026-11-01T08:00:00Z' })] }, 'coupon_reminder').reason, 'window_passed');
  assert.equal(decision({ leads: [lead({ source: 'webshop_quote' })] }, 'coupon_reminder'), undefined, 'other contacts never agreed');
  const used = order({ email: 'Peter@example.com', status: 'paid', created_at: '2026-11-01T10:00:00Z', items: [{ ...KEY, coupon: 5 }], consent_marketing: false });
  assert.equal(decision({ leads: [lead()], orders: [used] }, 'coupon_reminder').reason, 'coupon_used');
  assert.equal(decision({ leads: [lead()], orders: [{ ...used, items: [KEY], created_at: '2026-11-10T10:00:00Z' }] }, 'coupon_reminder').reason, 'bought_again');
  assert.equal(decision({ leads: [lead()] }, 'coupon_reminder', { couponCode: () => null }).reason, 'no_coupon_code');
});
const allMails = () => plan({
  orders: [order(), oldKey({ id: id(2), email: 'b@example.com' }), oldHousing({ id: id(3), email: 'c@example.com' }), unpaid({ id: id(4), email: 'd@example.com' }), order({ id: id(5), email: 'e@example.com', items: [LINES[0]], delivered_at: '2026-11-08T10:00:00Z' }), order({ id: id(6), email: 'f@example.com', items: [LINES[1]], delivered_at: '2026-11-08T10:00:00Z' })],
  leads: [lead()],
}).filter((d) => d.status === 'send');
await check('mails: sender, reason, unsubscribe link, recognisable subject, German only, and no claim we cannot keep', () => {
  const ds = allMails();
  assert.deepEqual([...new Set(ds.map((d) => d.flow))].sort(), [...flows.FLOW_IDS].sort());
  for (const { flow, mail } of ds) {
    for (const part of [mail.text, mail.html.replace(/&amp;/g, '&')]) {
      assert.ok(part.includes(mail.unsubscribeUrl), flow);
      assert.match(part, /Werbe-E-Mail:[^.]*per E-Mail bestätigt/, flow);
      assert.match(part, /Kapelstraat 9c[\s\S]*Bussum[\s\S]*Niederlande/, flow);
      assert.match(part, /KvK-Nr\.[^\d]*\d+[\s\S]*USt-IdNr\.[^\d]*NL/, flow);
      assert.doesNotMatch(part, /garantie|gratis|innerhalb von|kenteken|kennzeichen|vor ort|\bwij\b|sleutel(?!24)/i, flow);
    }
    assert.match(mail.subject, /Schlüssel für Auto/, flow);
    assert.match(mail.subject, /^(Erinnerung|Tipp von|Empfehlung von|Bitte um)/, flow);
    if (flow !== 'coupon_reminder') assert.doesNotMatch(`${mail.subject}${mail.text}`, /€|euro|rabatt|prozent|kostenlos/i, flow);
  }
  assert.doesNotMatch(ds.find((d) => d.flow === 'review_request').mail.text, /stern/i, 'asks for an opinion, not for five stars');
});

/* ── 9. the switch ────────────────────────────────────────────────────── */

await check('switch: off unless MARKETING_MAIL_ENABLED is exactly "true" and the flow is named', () => {
  assert.deepEqual(flows.enabledFlows({}), []);
  for (const v of ['1', 'yes', 'TRUE', ' true', 'on']) assert.deepEqual(flows.enabledFlows({ MARKETING_MAIL_ENABLED: v, MARKETING_FLOWS: 'review_request' }), [], v);
  assert.deepEqual(flows.enabledFlows({ MARKETING_MAIL_ENABLED: 'true' }), []);
  assert.deepEqual(flows.enabledFlows({ MARKETING_MAIL_ENABLED: 'true', MARKETING_FLOWS: 'review_request, nonsense,spare_key' }), ['review_request', 'spare_key']);
});
const ON = (f) => ({ MARKETING_MAIL_ENABLED: 'true', MARKETING_FLOWS: f });
function deps(env, over = {}) {
  const calls = { load: 0, send: [], claim: 0, failed: 0, stored: [] };
  return { calls, deps: {
    env, planOptions: opts(),
    loadSnapshot: async () => { calls.load += 1; return snap({ orders: [order(), oldKey({ id: id(2), email: 'b@example.com' })], leads: [lead()] }); },
    send: async (m, h) => { calls.send.push(h); return 'msg_42'; },
    claim: async () => { calls.claim += 1; return true; },
    markFailed: async () => { calls.failed += 1; },
    markSent: async (...a) => { calls.stored.push(a); },
    ...over,
  } };
}
await check('switch off: the runner sends nothing, claims nothing and does not even read the customers', async () => {
  for (const env of [{}, { MARKETING_MAIL_ENABLED: 'false', MARKETING_FLOWS: flows.FLOW_IDS.join() }, { MARKETING_MAIL_ENABLED: 'true' }, { MARKETING_FLOWS: 'review_request' }]) {
    const { deps: d, calls } = deps(env);
    assert.equal((await runner.runMarketing(d)).sent, 0);
    assert.equal(calls.send.length + calls.claim + calls.load, 0, JSON.stringify(env));
  }
});
await check('dry run: never sends, even with everything on; with everything off it still shows the plan', async () => {
  const on = deps(ON(flows.FLOW_IDS.join()));
  await runner.runMarketing(on.deps, { dryRun: true });
  const none = deps({});
  assert.ok((await runner.runMarketing(none.deps, { dryRun: true })).decisions.some((d) => d.status === 'send'));
  assert.equal(on.calls.send.length + on.calls.claim + none.calls.send.length + none.calls.claim, 0);
});
await check('switch on: only the named flow, with one-click headers; the message id is stored', async () => {
  const { deps: d, calls } = deps(ON('review_request'));
  const r = await runner.runMarketing(d);
  assert.equal(r.sent, 1);
  assert.ok(r.decisions.every((x) => x.flow === 'review_request'), 'a flow that is off takes nobody\'s 14 days');
  assert.match(calls.send[0]['List-Unsubscribe'], /^<https:\/\/shop\.test\/api\/afmelden\/o-[^>]+>$/);
  assert.equal(calls.send[0]['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.deepEqual(calls.stored, [['review_request', uid('o', 1), 'msg_42']]);
});
await check('switch on: no claim, no mail; a failed send is marked, not retried; an unreadable snapshot sends nothing', async () => {
  const a = deps(ON('review_request,spare_key'), { claim: async () => false });
  await runner.runMarketing(a.deps);
  assert.equal(a.calls.send.length, 0);
  const b = deps(ON('review_request'), { send: async () => false });
  assert.equal((await runner.runMarketing(b.deps)).failed, 1);
  assert.equal(b.calls.failed, 1);
  const c = deps(ON('review_request'), { loadSnapshot: async () => { throw new Error('unreadable'); } });
  await assert.rejects(runner.runMarketing(c.deps));
  assert.equal(c.calls.send.length, 0);
});
await check('claimSend: false when the row exists or the table does not', async () => {
  for (const code of ['23505', '42P01']) { withDb({}, { fail: { marketing_sends: code } }); assert.equal(await store.claimSend({ flow: 'battery', ref: 'x', email: 'a', sent_at: '' }), false); }
  withDb({});
  assert.equal(await store.claimSend({ flow: 'battery', ref: 'x', email: 'a', sent_at: '' }), true);
});
await check('loadSnapshot: reads past 1000 rows, and refuses to plan when any table is missing', async () => {
  const many = Array.from({ length: 2300 }, (_, i) => ({ email: `s${i}@example.com`, reason: 'unsubscribed' }));
  withDb({ marketing_suppressions: many, orders: [order()], leads: [lead(), lead({ id: id(102), source: 'webshop_quote' })], product_reviews: [{ id: id(1), order_id: id(1) }], marketing_sends: [] });
  const s = await store.loadSnapshot(NOW);
  assert.equal(s.suppressions.length, 2300, 'the API stops at 1000 rows by itself');
  assert.deepEqual([s.orders.length, s.leads.length, s.reviewedOrderIds], [1, 1, [id(1)]]);
  for (const table of ['marketing_suppressions', 'marketing_sends', 'orders', 'leads']) {
    withDb({}, { fail: { [table]: '42P01' } });
    await assert.rejects(store.loadSnapshot(NOW), /0086_marketing\.sql/, table);
  }
});

/* ── 10. the Resend webhook ───────────────────────────────────────────── */

const WH = `whsec_${Buffer.from('webhook-secret-for-the-check').toString('base64')}`;
const body = JSON.stringify({ type: 'email.complained', data: { to: ['Anna@example.com'] } });
const ts = String(Math.floor(NOW.getTime() / 1000));
await check('webhook: a genuine signature verifies; forged, stale, unsigned or without secret is refused', () => {
  const h = { id: 'msg_1', timestamp: ts, signature: `v1,bm9wZQ== v1,${svix.svixSign(WH, 'msg_1', ts, body)}` };
  assert.ok(svix.svixVerify(WH, h, body, Number(ts)));
  assert.equal(svix.svixVerify(WH, h, body.replace('Anna', 'Bob'), Number(ts)), false);
  assert.equal(svix.svixVerify(WH, { ...h, id: 'msg_2' }, body, Number(ts)), false);
  assert.equal(svix.svixVerify(WH, h, body, Number(ts) + 3600), false);
  assert.equal(svix.svixVerify('', h, body, Number(ts)), false);
  assert.equal(svix.svixVerify(WH, { ...h, signature: null }, body, Number(ts)), false);
});
await check('webhook: complaints and permanent bounces suppress; a temporary bounce or a delivery does not', () => {
  const ev = (type, bounce) => svix.suppressionFromEvent({ type, data: { to: ['a@example.com'], ...(bounce ? { bounce: { type: bounce } } : {}) } });
  assert.equal(ev('email.complained').reason, 'complained');
  assert.equal(ev('email.bounced', 'Permanent').reason, 'bounced');
  assert.equal(ev('email.bounced').reason, 'bounced');
  assert.equal(ev('email.bounced', 'Transient'), null);
  assert.equal(ev('email.delivered'), null);
});
await check('events: delivery only, never opens or clicks, only for our own marketing mails, and no address stored', async () => {
  const ev = (type) => svix.marketingEventFromPayload({ type, created_at: '2026-11-12T08:00:00Z', data: { email_id: 'msg_1', to: ['a@example.com'] } });
  for (const type of ['email.opened', 'email.clicked', 'email.sent', 'contact.created']) assert.equal(ev(type), null, type);
  assert.deepEqual(ev('email.delivered'), { type: 'delivered', providerId: 'msg_1', occurredAt: '2026-11-12T08:00:00.000Z' });
  const db = withDb({ marketing_sends: [{ id: id(1), provider_id: 'msg_1' }] });
  for (const providerId of ['msg_1', 'msg_1', 'msg_order_mail']) assert.equal(await store.recordEvent({ ...ev('email.delivered'), providerId, svixId: `s_${providerId}` }), true);
  assert.deepEqual(db.writes.map((w) => w.values), [{ svix_id: 's_msg_1', provider_id: 'msg_1', type: 'delivered', occurred_at: '2026-11-12T08:00:00.000Z' }]);
});

/* ── 11. cron, SQL, resume page, legal text ───────────────────────────── */

await check('cron: wrangler.jsonc and cron.mjs name the same schedules, each at most once a day', () => {
  const crons = JSON.parse(src('wrangler.jsonc').match(/"crons":\s*(\[[^\]]*\])/)[1]);
  assert.deepEqual(crons.sort(), Object.keys(cron.JOBS).sort());
  for (const c of crons) assert.match(c, /^\d+ \d+ \S+ \* \*$/);
  assert.ok(Object.values(cron.JOBS).includes('/api/marketing/run'));
  const worker = src('custom-worker.mjs');
  for (const name of ['DOQueueHandler', 'DOShardedTagCache', 'BucketCachePurge']) assert.ok(worker.includes(name), name);
});
await check('cron: calls the route with the secret; nothing without it; never throws', async () => {
  const log = console.log; console.log = () => {};
  const seen = [];
  const route = async (r) => { seen.push([r.url, r.headers.get('authorization')]); return new Response('{}'); };
  await cron.runJob('15 8 * * *', {}, route);
  await cron.runJob('1 1 1 1 1', { CRON_SECRET: 's' }, route);
  assert.equal(seen.length, 0);
  await cron.runJob('15 8 * * *', { CRON_SECRET: 's' }, route);
  assert.deepEqual(seen, [['https://schluesselfuerauto.de/api/marketing/run', 'Bearer s']]);
  await cron.runJob('15 8 * * *', { CRON_SECRET: 's' }, async () => { throw new Error('down'); });
  await cron.runJob('15 8 * * *', { CRON_SECRET: 's' }, async () => new Response('no', { status: 500 }));
  console.log = log;
});
await check('SQL: additive, safe to run twice, pending by default, closed to the browser roles', () => {
  const sql = src('supabase/0086_marketing.sql');
  for (const line of sql.split('\n').filter((l) => /^\s*(alter table .* add column|create (table|index))/i.test(l))) assert.match(line, /if not exists/i, line);
  assert.doesNotMatch(sql, /\b(drop|truncate)\b/i);
  assert.match(sql, /orders add column if not exists consent_marketing boolean not null default false/);
  for (const table of ['marketing_sends', 'marketing_events']) assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`));
  assert.match(sql, /revoke all on table public\.marketing_sends, public\.marketing_events from public, anon, authenticated/);
  assert.ok(sql.includes(`'${coupon.COUPON_SOURCE}'`), 'the retention function knows the coupon leads');
});
await check('resume page: signed link, pending orders only, and it writes nothing', () => {
  const page = src('src/app/bestelling/[order]/[token]/hervatten/page.tsx');
  assert.ok(page.indexOf('orderTokenValid') < page.indexOf("from('orders')"));
  assert.doesNotMatch(page, /\.(update|insert|upsert|delete)\(/);
  assert.match(page, /o\.status !== 'pending' \? 'closed'/);
  assert.match(src('next.config.ts'), /slug\('hervatten'\)/);
});
await check('privacy policy: has the section, and the code keeps its numbers', () => {
  const text = src('src/content/de/legal.ts');
  for (const s of ['8a. Werbung per E-Mail', 'Double-Opt-in', 'in 14 Tagen', 'Sperrliste', 'Resend']) assert.ok(text.includes(s), s);
  assert.equal(flows.TIMING.minGapDays, 14);
  assert.match(src('supabase/0086_marketing.sql'), /v_pending timestamptz := now\(\) - interval '14 days'/);
});

/* ── 12. the fixture the dry run uses ─────────────────────────────────── */

await check('fixture: the dry run selects exactly the people its notes say', () => {
  const raw = JSON.parse(src('scripts/fixtures/marketing-snapshot.json'));
  const category = (s) => (/^xhorse/.test(s) ? 'afstandsbedieningen' : /^sleutelbehuizing/.test(s) ? 'behuizingen' : 'batterijen');
  const ds = flows.planMarketing({ ...raw, now: new Date(raw.now) }, opts({ categoryOf: category }));
  const want = [...raw.orders, ...raw.leads].filter((r) => /SEND/.test(r._note)).map((r) => `${r._note.match(/SEND (\w+)/)[1]} ${r.email}`);
  assert.deepEqual(ds.filter((d) => d.status === 'send').map((d) => `${d.flow} ${d.email}`).sort(), want.sort());
  assert.equal(want.length, 6);
});

if (failures.length) {
  console.error(`FAILED ${failures.length} of ${passed + failures.length} checks:`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`OK: ${passed} checks passed`);
