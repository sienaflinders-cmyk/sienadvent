import { beforeAll, describe, expect, it } from 'vitest';
import { handle } from '../worker/index';
import type { Env } from '../worker/env';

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

// ---- A real RS256-signed Access token, checked against fake team keys ----
const TEAM = 'siena.cloudflareaccess.com';
const AUD = 'aud-123';
let keys: CryptoKeyPair;
let jwk: JsonWebKey;
const b64url = (b: ArrayBuffer | Uint8Array) => Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString('base64url');

beforeAll(async () => {
  keys = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = { ...(await crypto.subtle.exportKey('jwk', keys.publicKey)), kid: 'k1' } as JsonWebKey;
});

async function token(over: Record<string, unknown> = {}, signWith?: CryptoKey) {
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid: 'k1' })));
  const body = b64url(new TextEncoder().encode(JSON.stringify({ aud: [AUD], iss: `https://${TEAM}`, exp: 1_900_000_000, email: 'siena@example.com', ...over })));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signWith ?? keys.privateKey, new TextEncoder().encode(header + '.' + body));
  return `${header}.${body}.${b64url(sig)}`;
}
const certs: typeof fetch = async () => Response.json({ keys: [jwk] });

const NOW = new Date('2026-12-02T21:00:00Z');
function studioEnv(seed?: Record<string, unknown>, over: Partial<Env> = {}) {
  const { kv, store } = memoryKv(seed);
  const env = {
    ROLE: 'studio', ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, APP_URL: 'https://app.test',
    SIENADVENT: kv, ASSETS: { fetch: async () => new Response('<html>studio</html>') }, ...over,
  } as unknown as Env;
  return { env, store };
}
async function call(env: Env, path: string, init: RequestInit = {}, jwt?: string | null) {
  const headers = new Headers(init.headers);
  const t = jwt === undefined ? await token() : jwt;
  if (t) headers.set('Cf-Access-Jwt-Assertion', t);
  return handle(new Request('https://studio.test' + path, { ...init, headers }), env, NOW, certs);
}

describe('Cloudflare Access check on the Studio Worker', () => {
  it('lets a valid token in', async () => {
    const { env } = studioEnv();
    expect((await call(env, '/studio')).status).toBe(200);
  });

  it('refuses no token, a forged token, the wrong audience, an expired token', async () => {
    const { env } = studioEnv();
    const other = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    for (const t of [null, await token({}, other.privateKey), await token({ aud: ['someone-else'] }), await token({ exp: 1_000 }), 'not.a.jwt']) {
      expect((await call(env, '/api/studio/state', {}, t)).status).toBe(403);
    }
  });

  it('stays shut until Access is configured', async () => {
    const { env } = studioEnv({}, { ACCESS_AUD: '' });
    expect((await call(env, '/studio')).status).toBe(403);
  });

  it('the friends’ Worker has no Studio at all', async () => {
    const { env } = studioEnv({}, { ROLE: 'app' });
    for (const p of ['/studio', '/studio/preview', '/api/studio/state']) expect((await call(env, p)).status).toBe(404);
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
