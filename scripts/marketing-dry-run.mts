/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck — a Node script (node:module hooks, .ts imports the app's tsconfig does not model); run, not compiled.
//
// node scripts/marketing-dry-run.mts                      the fixture (scripts/fixtures/marketing-snapshot.json)
// node scripts/marketing-dry-run.mts --input export.json  a real export in the same shape
// node scripts/marketing-dry-run.mts --mails              also print every mail that would go out
// node scripts/marketing-dry-run.mts --now 2026-12-01     plan for another day
//
// Who would get which marketing mail today, and why everybody else would not.
// It cannot send: it imports only the pure planner (src/lib/marketing/flows.ts),
// never the runner, the mailer or the database, and it replaces fetch with a
// function that throws. Against the live data: /api/marketing/run?dry=1.
import { readFileSync } from 'node:fs';
import { appImports } from './marketing-hooks.mjs';

appImports();
globalThis.fetch = () => { throw new Error('marketing-dry-run must not make network calls'); };

const { planMarketing, FLOW_IDS } = await import('../src/lib/marketing/flows.ts');
const { SITE_CONFIG } = await import('../src/config/site.config.ts');

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const input = arg('--input') ?? new URL('./fixtures/marketing-snapshot.json', import.meta.url);
const raw = JSON.parse(readFileSync(input, 'utf8'));
const now = new Date(arg('--now') ?? raw.now ?? Date.now());

/* Product → category, from the generated catalogue (npm run catalog). */
const bySlug = new Map<string, string>();
try {
  const catalog = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url), 'utf8'));
  for (const p of catalog.products) for (const s of [p.urlSlug, p.slug, p.supplierSlug]) if (s) bySlug.set(s, p.category);
} catch {
  console.warn('! src/lib/catalog.json missing (run: npm run catalog): program_help, spare_key and battery find nothing\n');
}

const decisions = planMarketing(
  { now, orders: raw.orders ?? [], leads: raw.leads ?? [], reviewedOrderIds: raw.reviewedOrderIds ?? [], suppressions: raw.suppressions ?? [], sends: raw.sends ?? [] },
  {
    categoryOf: (slug) => bySlug.get(slug) ?? null,
    // Stand-ins so the links can be shown; the real ones are signed on the server.
    linkSecret: 'dry-run-example-secret-not-used-in-production',
    couponCode: () => 'SFA5-BEISPIEL',
    reviewUrl: (id) => `${SITE_CONFIG.domain}/review/${id}/BEISPIEL`,
    resumeUrl: (id) => `${SITE_CONFIG.domain}/bestellung/${id}/BEISPIEL/fortsetzen`,
  }
);

const pad = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s.padEnd(n));
const list = (status: string, title: string) => {
  const rows = decisions.filter((d) => d.status === status);
  console.log(`\n${title} (${rows.length}):`);
  console.log(rows.map((d) => `  ${pad(d.flow, 19)} ${pad(d.email, 24)} ${d.ref}  ${d.reason}`).join('\n') || '  none');
  return rows;
};

console.log(`Dry run for ${now.toISOString().slice(0, 10)}. Nothing is sent; the flows are off until MARKETING_MAIL_ENABLED and MARKETING_FLOWS are set.`);
const send = list('send', 'WOULD SEND today');
list('skip', 'DUE BUT STOPPED');
list('later', 'NOT DUE / ALREADY HANDLED');

console.log('\nPer flow (send / stopped / later):');
for (const f of FLOW_IDS) console.log(`  ${pad(f, 19)} ${['send', 'skip', 'later'].map((s) => decisions.filter((d) => d.flow === f && d.status === s).length).join(' / ')}`);

if (process.argv.includes('--mails')) {
  for (const d of send) console.log(`\n${'═'.repeat(72)}\n${d.flow} → ${d.mail.to}\nBetreff: ${d.mail.subject}\n${'─'.repeat(72)}\n${d.mail.text}`);
}
