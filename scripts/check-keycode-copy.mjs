// node scripts/check-keycode-copy.mjs
//
// The owner's rule, stated twice: a kenteken is not a sleutelcode. The shop
// cannot cut a blade from a plate, and the code cannot be looked up from one
// by us. Six places in the shop once said otherwise. This fails the moment one
// of them comes back.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FORBIDDEN = [
  /sleutelcode of (het |uw )?kenteken/i,
  /kenteken of (de |uw )?sleutelcode/i,
  /of uw kenteken, als u de code niet heeft/i,
  /(frezen|baard) op (uw |het )?kenteken/i,
  /sleutelcode .{0,20}via het kenteken/i,
  /geef uw kenteken op\. wij frezen/i,
  /Sleutelcode \(optioneel\)/,
  // The same claims in German: not from a Kennzeichen, and not from a FIN either.
  /Schlüsselcode oder (Ihr |das )?Kennzeichen/i,
  /Kennzeichen oder (Ihr |den )?Schlüsselcode/i,
  /Schlüsselcode oder (Ihre |die )?FIN/i,
  /oder (Ihre |die )?FIN, wenn Sie den Code nicht haben/i,
  /den Code selbst oder die FIN/i,
  /(Bart|fräsen) nach (Ihrem |dem )?Kennzeichen/i,
  /Schlüsselcode .{0,20}über das Kennzeichen/i,
  /Schlüsselcode \(optional\)/i,
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'catalog.json' || name === 'node_modules') continue;
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(ts|tsx|md)$/.test(name)) yield p;
  }
}

const hits = [];
for (const f of files(fileURLToPath(new URL('../src', import.meta.url)))) {
  const text = readFileSync(f, 'utf8');
  for (const re of FORBIDDEN) {
    const m = re.exec(text);
    if (m) hits.push(`${f.replace(/.*\/src\//, 'src/')}: "${m[0]}"`);
  }
}
assert.deepEqual(hits, [], `copy claims a code can come from a kenteken:\n  ${hits.join('\n  ')}`);

// And the checkout enforces it: cutting without a code is refused server-side.
const route = readFileSync(new URL('../src/app/api/checkout/route.ts', import.meta.url), 'utf8');
assert.match(route, /keycode_required/, 'api/checkout must refuse a cut without a sleutelcode');
const services = readFileSync(new URL('../src/lib/services.ts', import.meta.url), 'utf8');
assert.match(services, /cut_only: \{[^}]*cut: true/, 'cut_only needs a code');
assert.match(services, /cut_and_send: \{[^}]*cut: true/, 'cut_and_send needs a code');
assert.match(services, /mobile_tech: \{[^}]*cut: false/, 'the technician decodes the lock himself');
console.log('keycode copy ok — nothing promises a code from a kenteken; cutting requires a sleutelcode');
