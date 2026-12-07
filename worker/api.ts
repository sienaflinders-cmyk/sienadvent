// The friend-facing API. Pure functions of (request, env, now) so tests can fake the clock.
import type { Env } from './env';
import { currentDay, isOpen, secondsUntilNextUnlock, secondsUntilOpen } from '../shared/london';
import { FIRST_DAY, LAST_DAY } from '../shared/content';
import { getQuote } from './kv';

const NO_STORE = { 'Cache-Control': 'no-store' };

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: NO_STORE });

/** GET /api/today -> { day, secondsUntilNextUnlock, games } (games = which days are puzzles) */
export function today(now: Date, games: number[] = []): Response {
  return json({ day: currentDay(now), secondsUntilNextUnlock: secondsUntilNextUnlock(now), games });
}

/**
 * GET /api/day/:n -> { day, quote } once n December 07:00 London has passed,
 * otherwise 403 { secondsUntilOpen }. A future quote is never read from KV.
 */
export async function day(n: number, env: Env, now: Date, read = true): Promise<Response> {
  if (!Number.isInteger(n) || n < FIRST_DAY || n > LAST_DAY) return json({ error: 'No such window' }, 404);
  if (!isOpen(n, now)) return json({ secondsUntilOpen: secondsUntilOpen(n, now) }, 403);
  if (!read) return json({ day: n });
  return json({ day: n, quote: await getQuote(env, n) });
}
