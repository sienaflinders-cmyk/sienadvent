// Make one invite per friend in design-handoff/content/friends.json (never committed)
// and store them in KV. Safe to re-run: friends who already have an invite keep it.
//
//   node scripts/make-invites.mjs --remote --show Siena,Kako
//
// All links are written to invite-links.txt (git-ignored). Only the names in
// --show are printed (default: the tester only).
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';

const args = process.argv.slice(2);
const where = args.includes('--remote') ? '--remote' : '--local';
const base = (args[args.indexOf('--base') + 1] && args.includes('--base')) ? args[args.indexOf('--base') + 1] : 'https://sienadvent.sienaflinders.workers.dev';
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const slug = (n) => n.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase() || 'friend';
const six = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const wrangler = (...a) => execFileSync('npx', ['wrangler', ...a, '--binding', 'SIENADVENT', where], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const { friends, tester } = JSON.parse(readFileSync('design-handoff/content/friends.json', 'utf8'));
const show = args.includes('--show') ? args[args.indexOf('--show') + 1].split(',').map((s) => s.trim().toLowerCase()) : [tester.toLowerCase()];

// Existing invites: key "invite:<six>", metadata { name }.
const existing = JSON.parse(wrangler('kv', 'key', 'list', '--prefix', 'invite:'));
const byName = new Map(existing.map((k) => [k.metadata?.name, k.name.slice('invite:'.length)]));
const used = new Set(byName.values());

const fresh = [];
const links = [];
for (const f of friends) {
  let code = byName.get(f.name);
  if (!code) {
    do code = six(); while (used.has(code));
    used.add(code);
    const invite = { name: f.name, greetingName: f.greetingName, tester: f.name === tester || undefined, created: new Date().toISOString() };
    fresh.push({ key: `invite:${code}`, value: JSON.stringify(invite), metadata: { name: f.name } });
  }
  links.push({ name: f.name, code, link: `${base}/join/${slug(f.name)}-${code}` });
}

if (fresh.length) {
  const file = join(mkdtempSync(join(tmpdir(), 'sienadvent-')), 'invites.json');
  writeFileSync(file, JSON.stringify(fresh));
  wrangler('kv', 'bulk', 'put', file);
}
writeFileSync('invite-links.txt', links.map((l) => `${l.name}\t${l.code}\t${l.link}`).join('\n') + '\n');

console.log(`${fresh.length} new invite(s), ${links.length - fresh.length} kept (${where}). All links: invite-links.txt`);
for (const l of links.filter((l) => show.includes(l.name.toLowerCase()))) console.log(`${l.name}: ${l.link}   (code ${l.code})`);
