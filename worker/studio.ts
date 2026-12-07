// Studio API, for Siena only (the Studio Worker checks her password cookie first).
//   GET   /api/studio/state              quotes 3–25, friends with links, test clock, today
//   GET   /api/studio/quote/:n           { quote }   any day, for the preview
//   PUT   /api/studio/quote/:n           { quote }   (empty = delete)
//   POST  /api/studio/friends            { name, greetingName } -> new invite
//   PATCH /api/studio/friends/:six       { disabled?, greetingName? }
//   PUT   /api/studio/test-clock         { to: ISO | null }
//   GET   /api/studio/games              game days + who has played
//   PUT   /api/studio/games/:n           { answer, quote_best, quote_mid, quote_consolation }
//   DELETE /api/studio/games/:n          window n goes back to its normal quote
//   DELETE /api/studio/games/:n/plays/:six  reset one friend's game (for testing)
import type { Env } from './env';
import { json } from './api';
import { quoteKey, getQuote } from './kv';
import { fullCode, inviteKey, randomSix, SIX, type Invite } from './invites';
import { getSettings, type Settings } from './settings';
import { currentDay, secondsUntilNextUnlock } from '../shared/london';
import { FIRST_DAY, LAST_DAY } from '../shared/content';
import { gameStore } from './games/api';
import { KINDS } from './games/kinds';

export const MAX_QUOTE = 600;
const cleanName = (s: unknown) => (typeof s === 'string' ? s.trim().replace(/\s+/g, ' ').slice(0, 40) : '');
const validDay = (n: number) => Number.isInteger(n) && n >= FIRST_DAY && n <= LAST_DAY;
const DAYS = Array.from({ length: LAST_DAY - FIRST_DAY + 1 }, (_, i) => FIRST_DAY + i);

type Row = { six: string; invite: Invite };

async function listInvites(env: Env): Promise<Row[]> {
  const out: Row[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.SIENADVENT.list({ prefix: 'invite:', cursor });
    const rows = await Promise.all(page.keys.map(async (k) => {
      const raw = await env.SIENADVENT.get(k.name);
      return raw ? { six: k.name.slice('invite:'.length), invite: JSON.parse(raw) as Invite } : null;
    }));
    out.push(...rows.filter((r): r is Row => r !== null));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => a.invite.name.localeCompare(b.invite.name));
}

const link = (env: Env, inv: Invite, six: string) => `${env.APP_URL ?? ''}/join/${fullCode(inv, six)}`;
const friendView = (env: Env, { six, invite }: Row) => ({
  six, name: invite.name, greetingName: invite.greetingName, tester: !!invite.tester, disabled: !!invite.disabled, link: link(env, invite, six),
});

async function putInvite(env: Env, six: string, invite: Invite) {
  await env.SIENADVENT.put(inviteKey(six), JSON.stringify(invite), { metadata: { name: invite.name } });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try { return (await request.json()) as Record<string, unknown>; } catch { return {}; }
}

export async function studio(request: Request, env: Env, now: Date): Promise<Response> {
  const path = new URL(request.url).pathname.slice('/api/studio'.length);
  const method = request.method;

  if (path === '/state' && method === 'GET') {
    const quotes: Record<number, string> = {};
    await Promise.all(DAYS.map(async (n) => { quotes[n] = await getQuote(env, n); }));
    const settings = await getSettings(env);
    return json({
      today: currentDay(now),
      secondsUntilNextUnlock: secondsUntilNextUnlock(now),
      quotes,
      friends: (await listInvites(env)).map((r) => friendView(env, r)),
      testClock: settings.testOffsetSeconds ? new Date(now.getTime() + settings.testOffsetSeconds * 1000).toISOString() : null,
    });
  }

  const q = path.match(/^\/quote\/(\d{1,2})$/);
  if (q) {
    const n = Number(q[1]);
    if (!validDay(n)) return json({ error: 'No such window' }, 404);
    if (method === 'GET') return json({ day: n, quote: await getQuote(env, n) });
    if (method === 'PUT') {
      const { quote } = await readBody(request);
      if (typeof quote !== 'string') return json({ error: 'Send { quote: "..." }' }, 400);
      const text = quote.trim();
      if (text.length > MAX_QUOTE) return json({ error: `Keep it under ${MAX_QUOTE} characters` }, 400);
      if (text) await env.SIENADVENT.put(quoteKey(n), text);
      else await env.SIENADVENT.delete(quoteKey(n));
      return json({ day: n, quote: text });
    }
  }

  if (path === '/friends' && method === 'POST') {
    const b = await readBody(request);
    const name = cleanName(b.name);
    const greetingName = cleanName(b.greetingName) || name;
    if (!name) return json({ error: 'A first name is needed' }, 400);
    const existing = await listInvites(env);
    if (existing.some((r) => r.invite.name.toLowerCase() === name.toLowerCase())) return json({ error: `${name} already has an invite` }, 409);
    const used = new Set(existing.map((r) => r.six));
    let six = randomSix();
    while (used.has(six)) six = randomSix();
    const invite: Invite = { name, greetingName, created: now.toISOString() };
    await putInvite(env, six, invite);
    return json(friendView(env, { six, invite }), 201);
  }

  const f = path.match(/^\/friends\/([a-z0-9]{6})$/);
  if (f && method === 'PATCH') {
    const six = f[1];
    if (!SIX.test(six)) return json({ error: 'Bad code' }, 400);
    const raw = await env.SIENADVENT.get(inviteKey(six));
    if (!raw) return json({ error: 'No such friend' }, 404);
    const invite = JSON.parse(raw) as Invite;
    const b = await readBody(request);
    if (typeof b.disabled === 'boolean') invite.disabled = b.disabled || undefined;
    if (typeof b.greetingName === 'string' && cleanName(b.greetingName)) invite.greetingName = cleanName(b.greetingName);
    await putInvite(env, six, invite);
    return json(friendView(env, { six, invite }));
  }

  if (path === '/test-clock' && method === 'PUT') {
    const { to } = await readBody(request);
    const settings: Settings = await getSettings(env);
    if (to === null) delete settings.testOffsetSeconds;
    else {
      const target = new Date(String(to));
      if (isNaN(target.getTime())) return json({ error: 'Send { to: ISO time } or { to: null }' }, 400);
      settings.testOffsetSeconds = Math.round((target.getTime() - now.getTime()) / 1000);
    }
    await env.SIENADVENT.put('settings', JSON.stringify(settings));
    return json({ testClock: settings.testOffsetSeconds ? new Date(now.getTime() + settings.testOffsetSeconds * 1000).toISOString() : null });
  }

  const g = path.match(/^\/games(?:\/(\d{1,2}))?(?:\/plays\/([a-z0-9]{6}))?$/);
  if (g) {
    const store = gameStore(env);
    if (!store) return json({ error: 'The games database isn’t connected' }, 503);
    if (!g[1] && method === 'GET') {
      const games = await store.games();
      const plays: Record<number, { six: string; name: string; tester: boolean; guesses: number; status: string }[]> = {};
      await Promise.all(games.map(async (x) => {
        plays[x.day] = (await store.plays(x.day)).map((p) => ({
          six: p.six, name: p.name, tester: !!p.tester, guesses: (JSON.parse(p.guesses) as string[]).length, status: p.status,
        }));
      }));
      return json({ games, plays });
    }
    const n = Number(g[1]);
    if (!validDay(n)) return json({ error: 'No such window' }, 404);
    if (g[2] && method === 'DELETE') { await store.deletePlay(n, g[2]); return json({ ok: true }); }
    if (!g[2] && method === 'DELETE') { await store.deleteGame(n); return json({ ok: true }); }
    if (!g[2] && method === 'PUT') {
      const b = await readBody(request);
      const checked = KINDS.word.checkAnswer(String(b.answer ?? ''));
      if (!checked.ok) return json({ error: checked.error }, 400);
      const quote = (k: string) => {
        const v = typeof b[k] === 'string' ? (b[k] as string).trim() : '';
        return v.length > MAX_QUOTE ? null : v;
      };
      const [best, mid, cons] = [quote('quote_best'), quote('quote_mid'), quote('quote_consolation')];
      if (best === null || mid === null || cons === null) return json({ error: `Keep each quote under ${MAX_QUOTE} characters` }, 400);
      const row = { day: n, kind: 'word' as const, answer: checked.answer, quote_best: best, quote_mid: mid, quote_consolation: cons, updated_at: now.toISOString() };
      await store.putGame(row);
      return json(row);
    }
  }

  return json({ error: 'Not found' }, 404);
}
