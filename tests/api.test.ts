import { describe, expect, it } from 'vitest';
import { handle } from '../worker/index';
import type { Env } from '../worker/env';

// A pretend KV that also records which keys were read.
function fakeEnv(data: Record<string, string>) {
  const reads: string[] = [];
  const env = { SIENADVENT: { get: async (k: string) => { reads.push(k); return data[k] ?? null; } } } as unknown as Env;
  return { env, reads };
}
const get = (path: string, env: Env, iso: string) => handle(new Request('https://x.test' + path), env, new Date(iso));

describe('GET /api/today', () => {
  it('says day 2 and the seconds until 07:00 the night before launch', async () => {
    const { env } = fakeEnv({});
    const res = await get('/api/today', env, '2026-12-02T19:00:00Z');
    expect(await res.json()).toEqual({ day: 2, secondsUntilNextUnlock: 12 * 3600 });
  });
});

describe('GET /api/day/:n', () => {
  it('refuses a future window with 403 and never reads its quote', async () => {
    const { env, reads } = fakeEnv({ 'quote:3': 'secret' });
    const res = await get('/api/day/3', env, '2026-12-03T06:59:59Z');
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ secondsUntilOpen: 1 });
    expect(reads).toEqual([]);
  });

  it('gives the quote from 07:00', async () => {
    const { env } = fakeEnv({ 'quote:3': 'Hello' });
    const res = await get('/api/day/3', env, '2026-12-03T07:00:00Z');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ day: 3, quote: 'Hello' });
  });

  it('keeps past windows open for catch-up', async () => {
    const { env } = fakeEnv({ 'quote:3': 'Hello' });
    const res = await get('/api/day/3', env, '2026-12-20T10:00:00Z');
    expect(res.status).toBe(200);
  });

  it('rejects windows that do not exist', async () => {
    const { env } = fakeEnv({});
    expect((await get('/api/day/2', env, '2026-12-20T10:00:00Z')).status).toBe(404);
    expect((await get('/api/day/26', env, '2026-12-20T10:00:00Z')).status).toBe(404);
  });
});
