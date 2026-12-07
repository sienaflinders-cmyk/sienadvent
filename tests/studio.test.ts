import { describe, expect, it } from 'vitest';
import { handle } from '../worker/index';
import type { Env } from '../worker/env';
import { memoryStore } from '../worker/games/store';

// ---- A pretend KV with get/put/delete/list ----
function memoryKv(seed: Record<string, unknown> = {}) {
  const store = new Map<string, { v: string; m?: unknown }>(
    Object.entries(seed).map(([k, v]) => [k, { v: typeof v === 'string' ? v : JSON.stringify(v) }]),
  );
  return {
    store,
    kv: {
      get: async (k: string, type?: string) => { const e = store.get(k); return e ? (type === 'json' ? JSON.parse(e.v) : e.v) : null; },
      put: async (k: string, v: string, o?: { metadata?: unknown }) => { store.set(k, { v, m: o?.metadata }); },
      delete: async (k: string) => { store.delete(k); },
      list: async ({ prefix }: { prefix: string }) => ({
        keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: store.get(name)!.m })),
        list_complete: true,
      }),
    },
  };
}

// ---- Studio password lock ----
const PASSWORD = 'correct horse battery';
const NOW = new Date('2026-12-02T21:00:00Z');
function studioEnv(seed?: Record<string, unknown>, over: Partial<Env> = {}) {
  const { kv, store } = memoryKv(seed);
  const env = {
    ROLE: 'studio', STUDIO_PASSWORD: PASSWORD, STUDIO_SESSION_KEY: 'test-session-key', APP_URL: 'https://app.test',
    SIENADVENT: kv, ASSETS: { fetch: async () => new Response('<html>studio</html>') }, ...over,
  } as unknown as Env;
  return { env, store };
}
async function login(env: Env, password = PASSWORD, at = NOW) {
  return handle(new Request('https://studio.test/api/studio/login', { method: 'POST', body: JSON.stringify({ password }) }), env, at);
}
async function sessionFor(env: Env): Promise<string> {
  const res = await login(env);
  return res.headers.get('Set-Cookie')!.split(';')[0];
}
async function call(env: Env, path: string, init: RequestInit = {}, cookie?: string | null) {
  const headers = new Headers(init.headers);
  const c = cookie === undefined ? await sessionFor(env) : cookie;
  if (c) headers.set('Cookie', c);
  return handle(new Request('https://studio.test' + path, { ...init, headers }), env, NOW);
}

describe('Studio password lock', () => {
  it('the right password sets a 30-day HttpOnly, Strict, Secure cookie that opens the API', async () => {
    const { env } = studioEnv();
    const res = await login(env);
    expect(res.status).toBe(200);
    const cookie = res.headers.get('Set-Cookie')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect((await call(env, '/api/studio/state', {}, cookie.split(';')[0])).status).toBe(200);
  });

  it('a wrong password gets no cookie', async () => {
    const { env } = studioEnv();
    const res = await login(env, 'guess');
    expect(res.status).toBe(401);
    expect(res.headers.get('Set-Cookie')).toBeNull();
  });

  it('no cookie, a forged cookie or an expired cookie cannot use the API', async () => {
    const { env } = studioEnv();
    const real = await sessionFor(env);
    const [, value] = real.split('=');
    const [exp, sig] = value.split('.');
    const forged = `sienadvent_studio=${Number(exp) + 999999}.${sig}`;
    for (const c of [null, 'sienadvent_studio=123.abc', forged]) expect((await call(env, '/api/studio/state', {}, c)).status).toBe(401);
    const later = new Date(NOW.getTime() + 31 * 86400_000);
    const res = await handle(new Request('https://studio.test/api/studio/state', { headers: { Cookie: real } }), env, later);
    expect(res.status).toBe(401);
  });

  it('a cookie signed with a different key is refused', async () => {
    const { env } = studioEnv();
    const cookie = await sessionFor(env);
    const { env: other } = studioEnv({}, { STUDIO_SESSION_KEY: 'another-key' });
    expect((await call(other, '/api/studio/state', {}, cookie)).status).toBe(401);
  });

  it('stays locked with no password, a too-short password, or no session key', async () => {
    for (const over of [{ STUDIO_PASSWORD: '' }, { STUDIO_PASSWORD: 'short' }, { STUDIO_SESSION_KEY: '' }] as Partial<Env>[]) {
      const { env } = studioEnv({}, over);
      expect((await login(env, over.STUDIO_PASSWORD ?? PASSWORD)).status).toBe(503);
      expect((await call(env, '/api/studio/state', {}, 'sienadvent_studio=1.x')).status).toBe(401);
    }
  });

  it('the friends’ Worker has no Studio at all', async () => {
    const { env } = studioEnv({}, { ROLE: 'app' });
    for (const p of ['/studio', '/studio/preview', '/api/studio/state', '/api/studio/login']) expect((await call(env, p, {}, null)).status).toBe(404);
  });

  it('friends’ invite cookies don’t open Studio', async () => {
    const { env } = studioEnv({ 'invite:x7k2pq': { name: 'Kako', greetingName: 'Kako', created: 'x' } });
    expect((await call(env, '/api/studio/state', {}, 'sienadvent=x7k2pq')).status).toBe(401);
  });
});

describe('Studio API', () => {
  it('saves, reads and clears a quote', async () => {
    const { env, store } = studioEnv();
    await call(env, '/api/studio/quote/4', { method: 'PUT', body: JSON.stringify({ quote: '  Why did the snowman smile?  ' }) });
    expect(store.get('quote:4')!.v).toBe('Why did the snowman smile?');
    expect(await (await call(env, '/api/studio/quote/4')).json()).toEqual({ day: 4, quote: 'Why did the snowman smile?' });
    await call(env, '/api/studio/quote/4', { method: 'PUT', body: JSON.stringify({ quote: '' }) });
    expect(store.has('quote:4')).toBe(false);
  });

  it('refuses days outside 3–25', async () => {
    const { env } = studioEnv();
    expect((await call(env, '/api/studio/quote/26', { method: 'PUT', body: JSON.stringify({ quote: 'x' }) })).status).toBe(404);
  });

  it('adds a friend with a working link, and refuses a duplicate', async () => {
    const { env, store } = studioEnv();
    const res = await call(env, '/api/studio/friends', { method: 'POST', body: JSON.stringify({ name: 'Robin' }) });
    expect(res.status).toBe(201);
    const f = (await res.json()) as { six: string; link: string; greetingName: string };
    expect(f.link).toBe(`https://app.test/join/robin-${f.six}`);
    expect(f.greetingName).toBe('Robin');
    expect(JSON.parse(store.get(`invite:${f.six}`)!.v).name).toBe('Robin');
    expect((await call(env, '/api/studio/friends', { method: 'POST', body: JSON.stringify({ name: 'robin' }) })).status).toBe(409);
  });

  it('disabling a friend locks their phone out of the app', async () => {
    const seed = { 'invite:x7k2pq': { name: 'Kako', greetingName: 'Kako', created: 'x' } };
    const { env } = studioEnv(seed);
    await call(env, '/api/studio/friends/x7k2pq', { method: 'PATCH', body: JSON.stringify({ disabled: true }) });
    const app = { ...env, ROLE: 'app' } as Env;
    const res = await handle(new Request('https://app.test/api/today', { headers: { Cookie: 'sienadvent=x7k2pq' } }), app, NOW);
    expect(res.status).toBe(401);
  });

  it('sets and clears the test clock', async () => {
    const { env, store } = studioEnv();
    await call(env, '/api/studio/test-clock', { method: 'PUT', body: JSON.stringify({ to: '2026-12-03T07:01:00Z' }) });
    expect(JSON.parse(store.get('settings')!.v).testOffsetSeconds).toBe(10 * 3600 + 60);
    await call(env, '/api/studio/test-clock', { method: 'PUT', body: JSON.stringify({ to: null }) });
    expect(JSON.parse(store.get('settings')!.v).testOffsetSeconds).toBeUndefined();
  });

  it('state lists all 23 days and the friends', async () => {
    const { env } = studioEnv({ 'quote:3': 'Hi', 'invite:x7k2pq': { name: 'Kako', greetingName: 'Kako', created: 'x' } });
    const s = (await (await call(env, '/api/studio/state')).json()) as { quotes: Record<string, string>; friends: unknown[]; today: number };
    expect(Object.keys(s.quotes)).toHaveLength(23);
    expect(s.quotes['3']).toBe('Hi');
    expect(s.friends).toHaveLength(1);
    expect(s.today).toBe(2);
  });
});

describe('Studio games', () => {
  it('needs the password, checks the word, and saves a game', async () => {
    const games = memoryStore();
    const { env } = studioEnv({}, { GAMES: games });
    expect((await call(env, '/api/studio/games', {}, null)).status).toBe(401);
    const bad = await call(env, '/api/studio/games/8', { method: 'PUT', body: JSON.stringify({ answer: 'four' }) });
    expect(bad.status).toBe(400);
    const ok = await call(env, '/api/studio/games/8', { method: 'PUT', body: JSON.stringify({ answer: ' CAROL ', quote_best: 'A', quote_mid: 'B', quote_consolation: 'C' }) });
    expect(ok.status).toBe(200);
    expect((await games.game(8))?.answer).toBe('carol');
    const list = (await (await call(env, '/api/studio/games')).json()) as { games: { day: number }[] };
    expect(list.games.map((g) => g.day)).toEqual([8]);
    await call(env, '/api/studio/games/8', { method: 'DELETE' });
    expect(await games.game(8)).toBeNull();
  });

  it('the friends’ Worker has no games editing', async () => {
    const { env } = studioEnv({}, { ROLE: 'app', GAMES: memoryStore() });
    expect((await call(env, '/api/studio/games', {}, null)).status).toBe(404);
  });
});
