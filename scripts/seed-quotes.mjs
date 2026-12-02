// One-time: copy the non-empty quotes from design-handoff/content/quotes.json into KV.
// Usage: node scripts/seed-quotes.mjs --remote   (or --local for the dev server)
// After launch, edit quotes in Studio instead: re-running this would overwrite those days.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const where = process.argv.includes('--remote') ? '--remote' : '--local';
const { days } = JSON.parse(readFileSync('design-handoff/content/quotes.json', 'utf8'));
const entries = Object.entries(days).filter(([, q]) => q.trim()).map(([d, q]) => ({ key: `quote:${d}`, value: q }));
const file = join(mkdtempSync(join(tmpdir(), 'sienadvent-')), 'quotes.json');
writeFileSync(file, JSON.stringify(entries));
execFileSync('npx', ['wrangler', 'kv', 'bulk', 'put', file, '--binding', 'SIENADVENT', where], { stdio: 'inherit' });
console.log(`Seeded ${entries.length} quote(s) (${entries.map((e) => e.key).join(', ')}) ${where}`);
