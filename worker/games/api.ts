// Game windows, for friends:
//   GET  /api/game/:n              my board so far (answer only once finished)
//   POST /api/game/:n/guess        { guess } -> my updated board
//   GET  /api/game/:n/leaderboard  fewest guesses, then earliest finish
// And the gate used by /api/day/:n: a game window's quote is only sent once the
// friend has finished, and it's the quote for their tier.
// Everything checks London time first: nothing about a game leaks before 07:00.
import type { Env } from '../env';
import type { Invite } from '../invites';
import { json } from '../api';
import { getQuote } from '../kv';
import { isOpen, secondsUntilOpen } from '../../shared/london';
import { FIRST_DAY, LAST_DAY } from '../../shared/content';
import { rankBoard, tierFor, type BoardEntry, type PlayView } from '../../shared/game';
import { KINDS } from './kinds';
import { d1Store, type GameRow, type GameStore, type PlayRow } from './store';

export function gameStore(env: Env): GameStore | null {
  return env.GAMES ?? (env.DB ? d1Store(env.DB) : null);
}

export type Me = { six: string; invite: Invite };

const words = (p: PlayRow | null): string[] => (p ? (JSON.parse(p.guesses) as string[]) : []);

export function view(game: GameRow, play: PlayRow | null): PlayView {
  const kind = KINDS[game.kind];
  const guesses = words(play);
  const status = play?.status ?? 'playing';
  const done = status !== 'playing';
  return {
    day: game.day,
    kind: game.kind,
    length: kind.length,
    maxGuesses: kind.maxGuesses,
    rows: guesses.map((w) => ({ word: w, marks: kind.mark(w, game.answer) })),
    status,
    ...(done ? { answer: game.answer, tier: tierFor(status, guesses.length)! } : {}),
  };
}

/** Days that are games (fine to tell phones: it's not the answer, just "this one's a puzzle"). */
export async function gameDays(env: Env): Promise<number[]> {
  const store = gameStore(env);
  if (!store) return [];
  try { return (await store.games()).map((g) => g.day); } catch { return []; }
}

const validDay = (n: number) => Number.isInteger(n) && n >= FIRST_DAY && n <= LAST_DAY;

/** Routes under /api/game/. Returns null if the path isn't a game route. */
export async function gameRoute(request: Request, env: Env, me: Me, clock: Date, now: Date): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  const m = path.match(/^\/api\/game\/(\d{1,2})(\/guess|\/leaderboard)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  const action = m[2] ?? '';
  const isPost = action === '/guess';
  if (isPost !== (request.method === 'POST')) return json({ error: 'Method not allowed' }, 405);
  if (!validDay(n)) return json({ error: 'No such window' }, 404);
  if (!isOpen(n, clock)) return json({ secondsUntilOpen: secondsUntilOpen(n, clock) }, 403);
  const store = gameStore(env);
  const game = store ? await store.game(n) : null;
  if (!store || !game) return json({ error: 'No game in this window' }, 404);

  if (action === '/leaderboard') {
    const ranked = rankBoard((await store.finished(n)).map((p) => ({
      name: p.name, guesses: words(p).length, status: p.status as 'won' | 'lost', finishedAt: p.finished_at ?? '', me: p.six === me.six,
    })));
    return json({ day: n, entries: ranked satisfies BoardEntry[] });
  }

  let play = await store.play(n, me.six);
  if (!isPost) return json(view(game, play));

  // A guess.
  const kind = KINDS[game.kind];
  const body = (await request.json().catch(() => ({}))) as { guess?: unknown };
  if (!play) {
    await store.startPlay({
      day: n, six: me.six, name: me.invite.name, tester: me.invite.tester ? 1 : 0,
      guesses: '[]', status: 'playing', started_at: now.toISOString(), finished_at: null,
    });
    play = await store.play(n, me.six);
  }
  if (!play) return json({ error: 'Try again' }, 500);
  if (play.status !== 'playing') return json({ ...view(game, play), error: 'Already finished' }, 409);
  const checked = kind.check(String(body.guess ?? ''), game.answer);
  if (!checked.ok) return json({ ...view(game, play), error: checked.error }, 400);
  const before = words(play);
  const after = [...before, checked.guess];
  const status = checked.guess === game.answer ? 'won' : after.length >= kind.maxGuesses ? 'lost' : 'playing';
  const saved = await store.savePlay(n, me.six, before.length, after, status, status === 'playing' ? null : now.toISOString());
  const latest = await store.play(n, me.six);
  if (!saved) return json({ ...view(game, latest), error: 'That guess was already counted' }, 409);
  return json(view(game, latest));
}

/**
 * For /api/day/:n once the window is open. null = not a game day (use the normal quote).
 * Otherwise: 403 { game } until this friend has finished, then their tier's quote.
 */
export async function gameQuote(n: number, env: Env, me: Me): Promise<Response | null> {
  const store = gameStore(env);
  const game = store ? await store.game(n) : null;
  if (!store || !game) return null;
  const play = await store.play(n, me.six);
  if (!play || play.status === 'playing') return json({ game: game.kind, secondsUntilOpen: 0 }, 403);
  const tier = tierFor(play.status, words(play).length)!;
  const picked = { best: game.quote_best, mid: game.quote_mid, consolation: game.quote_consolation }[tier];
  return json({ day: n, quote: picked || (await getQuote(env, n)), tier });
}
