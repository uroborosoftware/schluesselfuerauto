// Shared by check-marketing.mts and marketing-dry-run.mts: bare Node resolves the
// app's "@/..." alias and extensionless imports; `fakes` replaces modules by name.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

// This shop is the German one; the config reads this on import.
process.env.NEXT_PUBLIC_MARKET = 'de';

const HAS_EXT = /\.(ts|tsx|mts|js|mjs|jsx|json)$/;
/** "x" is x.ts or x/index.ts ("@/i18n" is a directory); same as scripts/check-order-finalize.mjs. */
const source = (path, from) => {
  if (HAS_EXT.test(path)) return new URL(path, from).href;
  const file = new URL(`${path}.ts`, from);
  return existsSync(file) ? file.href : new URL(`${path}/index.ts`, from).href;
};

export const appImports = (fakes = {}) => registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
    if (fakes[specifier]) return { url: `data:text/javascript,${encodeURIComponent(fakes[specifier])}`, shortCircuit: true };
    if (specifier === 'next/server') return nextResolve('next/server.js', context);
    if (specifier.startsWith('@/')) return nextResolve(source(`../src/${specifier.slice(2)}`, import.meta.url), context);
    if (/^\.\.?\//.test(specifier) && context.parentURL?.includes('/src/')) return nextResolve(source(specifier, context.parentURL), context);
    return nextResolve(specifier, context);
  },
});
