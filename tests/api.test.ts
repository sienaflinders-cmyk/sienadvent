import { describe, expect, it } from 'vitest';
import { handle } from '../worker/index';
import type { Env } from '../worker/env';

const KAKO = { name: 'Kako', greetingName: 'Kako', created: '2026-12-02' };
const SIENA = { name: 'Siena', greetingName: 'Siena', tester: true, created: '2026-12-02' };

// A pretend KV that also records which keys were read, and a pretend ASSETS.
function fakeEnv(data: Record<string, unknown>) {
  const reads: string[] = [];
  const store: Record<string, string> = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
  );
  const env = {
    SIENADVENT: {
      get: async (k: string, type?: string) => {
        reads.push(k);
        const v = store[k];
        if (v === undefined) return null;
        return type === 'json' ? JSON.parse(v) : v;
      },
    },
    ASSETS: { fetch: async () => new Response('<html>app</html>', { headers: { 'Content-Type': 'text/html' } }) },
  } as unknown as Env;
  return { env, reads };
}

const req = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set('Cookie', `sienadvent=${init.cookie}`);
  return new Request('https://x.test' + path, { ...init, headers });
};
const at = (iso: string) => new Date(iso);

describe('login', () => {
  it('/join/<code> sets a long-lived HttpOnly cookie and shows the app at that URL', async () => {
    const { env } = fakeEnv({ 'invite:x7k2pq': KAKO });
    const res = await handle(req('/join/kako-x7k2pq'), env, at('2026-12-02T20:00:00Z'));
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('app');
    const cookie = res.headers.get('Set-Cookie')!;
    expect(cookie).toContain('sienadvent=x7k2pq');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toMatch(/Max-Age=\d{8}/);
  });

  it('an unknown or disabled code redirects to the code screen without a cookie', async () => {
    const { env } = fakeEnv({ 'invite:abcdef': { ...KAKO, disabled: true } });
    for (const path of ['/join/kako-zzzzzz', '/join/kako-abcdef', '/join/nonsense']) {
      const res = await handle(req(path), env, at('2026-12-02T20:00:00Z'));
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toContain('invite=invalid');
      expect(res.headers.get('Set-Cookie')).toBeNull();
    }
  });

  it('POST /api/login accepts the 6 characters in any case', async () => {
    const { env } = fakeEnv({ 'invite:x7k2pq': KAKO });
    const res = await handle(req('/api/login', { method: 'POST', body: JSON.stringify({ code: ' X7K2PQ ' }) }), env, at('2026-12-02T20:00:00Z'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ join: '/join/kako-x7k2pq' });
    expect(res.headers.get('Set-Cookie')).toContain('sienadvent=x7k2pq');
  });

  it('POST /api/login rejects a wrong code', async () => {
    const { env } = fakeEnv({ 'invite:x7k2pq': KAKO });
    const res = await handle(req('/api/login', { method: 'POST', body: JSON.stringify({ code: 'aaaaaa' }) }), env, at('2026-12-02T20:00:00Z'));
    expect(res.status).toBe(401);
  });
});

describe('/api needs a valid invite', () => {
  it('401 without a cookie, with a made-up cookie, or once the invite is disabled', async () => {
    const { env } = fakeEnv({ 'invite:abcdef': { ...KAKO, disabled: true } });
    for (const cookie of [undefined, 'zzzzzz', 'abcdef']) {
      const res = await handle(req('/api/today', { cookie }), env, at('2026-12-02T20:00:00Z'));
      expect(res.status).toBe(401);
    }
  });

  it('/api/me returns only the greeting name', async () => {
    const { env } = fakeEnv({ 'invite:x7k2pq': KAKO });
    const res = await handle(req('/api/me', { cookie: 'x7k2pq' }), env, at('2026-12-02T20:00:00Z'));
    expect(await res.json()).toEqual({ name: 'Kako' });
  });
});

describe('GET /api/today and /api/day/:n', () => {
  const env = () => fakeEnv({ 'invite:x7k2pq': KAKO, 'quote:3': 'Hello' });

  it('says day 2 and the seconds until 07:00 the night before launch', async () => {
    const res = await handle(req('/api/today', { cookie: 'x7k2pq' }), env().env, at('2026-12-02T19:00:00Z'));
    expect(await res.json()).toEqual({ day: 2, secondsUntilNextUnlock: 12 * 3600, games: [] });
  });

  it('refuses a future window with 403 and never reads its quote', async () => {
    const { env: e, reads } = env();
    const res = await handle(req('/api/day/3', { cookie: 'x7k2pq' }), e, at('2026-12-03T06:59:59Z'));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ secondsUntilOpen: 1 });
    expect(reads).not.toContain('quote:3');
  });

  it('gives the quote from 07:00, and keeps it open for catch-up', async () => {
    for (const iso of ['2026-12-03T07:00:00Z', '2026-12-20T10:00:00Z']) {
      const res = await handle(req('/api/day/3', { cookie: 'x7k2pq' }), env().env, at(iso));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ day: 3, quote: 'Hello' });
    }
  });

  it('rejects windows that do not exist', async () => {
    for (const n of [2, 26]) {
      const res = await handle(req(`/api/day/${n}`, { cookie: 'x7k2pq' }), env().env, at('2026-12-20T10:00:00Z'));
      expect(res.status).toBe(404);
    }
  });
});

describe('test clock', () => {
  const offset = 12 * 3600; // pretend it is 12 hours later
  const data = { 'invite:x7k2pq': KAKO, 'invite:s2e3n4': SIENA, 'quote:3': 'Hello', settings: { testOffsetSeconds: offset } };

  it('lets the tester (Siena) open window 3 early', async () => {
    const { env } = fakeEnv(data);
    const res = await handle(req('/api/day/3', { cookie: 's2e3n4' }), env, at('2026-12-02T20:00:00Z'));
    expect(res.status).toBe(200);
  });

  it('does not change anything for other friends (Kako)', async () => {
    const { env } = fakeEnv(data);
    const res = await handle(req('/api/day/3', { cookie: 'x7k2pq' }), env, at('2026-12-02T20:00:00Z'));
    expect(res.status).toBe(403);
  });
});

describe('manifest', () => {
  it('points the home-screen app at the friend’s own join link', async () => {
    const { env } = fakeEnv({ 'invite:x7k2pq': KAKO });
    const res = await handle(req('/manifest.webmanifest', { cookie: 'x7k2pq' }), env, at('2026-12-02T20:00:00Z'));
    const m = (await res.json()) as { start_url: string; name: string; display: string };
    expect(m).toMatchObject({ name: 'Sienadvent', display: 'standalone', start_url: '/join/kako-x7k2pq' });
  });

  it('falls back to / when not logged in', async () => {
    const { env } = fakeEnv({});
    const res = await handle(req('/manifest.webmanifest'), env, at('2026-12-02T20:00:00Z'));
    expect(((await res.json()) as { start_url: string }).start_url).toBe('/');
  });
});
