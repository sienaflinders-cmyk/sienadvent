// Test clock for tester invites only (Siena). Everyone else always gets real London time.
//   node scripts/test-clock.mjs --remote --to 2026-12-03T07:01:00Z   pretend it's that moment now (time keeps ticking)
//   node scripts/test-clock.mjs --remote --off                       back to real time (do this before launch!)
//   node scripts/test-clock.mjs --remote                             show the current setting
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const where = args.includes('--remote') ? '--remote' : '--local';
const kv = (...a) => execFileSync('npx', ['wrangler', 'kv', 'key', ...a, '--binding', 'SIENADVENT', where], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

let settings = {};
try { settings = JSON.parse(kv('get', 'settings')); } catch { /* none yet */ }

if (args.includes('--off')) {
  delete settings.testOffsetSeconds;
} else if (args.includes('--to')) {
  const target = new Date(args[args.indexOf('--to') + 1]);
  if (isNaN(target)) throw new Error('Use an ISO time like 2026-12-03T07:01:00Z');
  settings.testOffsetSeconds = Math.round((target.getTime() - Date.now()) / 1000);
}
if (args.includes('--off') || args.includes('--to')) kv('put', 'settings', JSON.stringify(settings));

const off = settings.testOffsetSeconds;
console.log(off ? `Test clock ON (${where}): Siena sees ${new Date(Date.now() + off * 1000).toISOString()} (offset ${off}s)` : `Test clock OFF (${where}): real time for everyone`);
