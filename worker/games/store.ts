// Where games and plays are kept: D1 on Cloudflare (tables in migrations/),
// or a plain in-memory copy in tests. Same methods either way.
import type { GameKind, PlayStatus } from '../../shared/game';

export type GameRow = {
  day: number;
  kind: GameKind;
  answer: string;
  quote_best: string;
  quote_mid: string;
  quote_consolation: string;
  updated_at: string;
};

export type PlayRow = {
  day: number;
  six: string;
  name: string;
  tester: number;
  guesses: string; // JSON list of words
  status: PlayStatus;
  started_at: string;
  finished_at: string | null;
};

export interface GameStore {
  game(day: number): Promise<GameRow | null>;
  games(): Promise<GameRow[]>;
  putGame(g: GameRow): Promise<void>;
  deleteGame(day: number): Promise<void>;
  play(day: number, six: string): Promise<PlayRow | null>;
  /** Adds a fresh play unless one exists already. */
  startPlay(p: PlayRow): Promise<void>;
  /** Saves new guesses only if the play still has `before` guesses (so a double tap can't count twice). */
  savePlay(day: number, six: string, before: number, guesses: string[], status: PlayStatus, finishedAt: string | null): Promise<boolean>;
  finished(day: number): Promise<PlayRow[]>;
  plays(day: number): Promise<PlayRow[]>;
  deletePlay(day: number, six: string): Promise<void>;
}

export function d1Store(db: D1Database): GameStore {
  return {
    game: (day) => db.prepare('SELECT * FROM games WHERE day = ?').bind(day).first<GameRow>(),
    games: async () => (await db.prepare('SELECT * FROM games ORDER BY day').all<GameRow>()).results,
    putGame: async (g) => {
      await db.prepare(
        `INSERT INTO games (day, kind, answer, quote_best, quote_mid, quote_consolation, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day) DO UPDATE SET kind = excluded.kind, answer = excluded.answer, quote_best = excluded.quote_best,
           quote_mid = excluded.quote_mid, quote_consolation = excluded.quote_consolation, updated_at = excluded.updated_at`,
      ).bind(g.day, g.kind, g.answer, g.quote_best, g.quote_mid, g.quote_consolation, g.updated_at).run();
    },
    deleteGame: async (day) => { await db.prepare('DELETE FROM games WHERE day = ?').bind(day).run(); },
    play: (day, six) => db.prepare('SELECT * FROM plays WHERE day = ? AND six = ?').bind(day, six).first<PlayRow>(),
    startPlay: async (p) => {
      await db.prepare('INSERT OR IGNORE INTO plays (day, six, name, tester, guesses, status, started_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(p.day, p.six, p.name, p.tester, p.guesses, p.status, p.started_at).run();
    },
    savePlay: async (day, six, before, guesses, status, finishedAt) => {
      const r = await db.prepare(
        `UPDATE plays SET guesses = ?, status = ?, finished_at = ?
         WHERE day = ? AND six = ? AND status = 'playing' AND json_array_length(guesses) = ?`,
      ).bind(JSON.stringify(guesses), status, finishedAt, day, six, before).run();
      return (r.meta.changes ?? 0) > 0;
    },
    finished: async (day) => (await db.prepare(`SELECT * FROM plays WHERE day = ? AND status != 'playing' AND tester = 0`).bind(day).all<PlayRow>()).results,
    plays: async (day) => (await db.prepare('SELECT * FROM plays WHERE day = ? ORDER BY started_at').bind(day).all<PlayRow>()).results,
    deletePlay: async (day, six) => { await db.prepare('DELETE FROM plays WHERE day = ? AND six = ?').bind(day, six).run(); },
  };
}

/** For tests: the same behaviour, kept in memory. */
export function memoryStore(seed: GameRow[] = []): GameStore & { rows: { games: Map<number, GameRow>; plays: Map<string, PlayRow> } } {
  const games = new Map(seed.map((g) => [g.day, g]));
  const plays = new Map<string, PlayRow>();
  const key = (d: number, s: string) => `${d}:${s}`;
  return {
    rows: { games, plays },
    game: async (day) => games.get(day) ?? null,
    games: async () => [...games.values()].sort((a, b) => a.day - b.day),
    putGame: async (g) => { games.set(g.day, { ...g }); },
    deleteGame: async (day) => { games.delete(day); },
    play: async (day, six) => { const p = plays.get(key(day, six)); return p ? { ...p } : null; },
    startPlay: async (p) => { if (!plays.has(key(p.day, p.six))) plays.set(key(p.day, p.six), { ...p }); },
    savePlay: async (day, six, before, guesses, status, finishedAt) => {
      const p = plays.get(key(day, six));
      if (!p || p.status !== 'playing' || (JSON.parse(p.guesses) as string[]).length !== before) return false;
      plays.set(key(day, six), { ...p, guesses: JSON.stringify(guesses), status, finished_at: finishedAt });
      return true;
    },
    finished: async (day) => [...plays.values()].filter((p) => p.day === day && p.status !== 'playing' && !p.tester),
    plays: async (day) => [...plays.values()].filter((p) => p.day === day),
    deletePlay: async (day, six) => { plays.delete(key(day, six)); },
  };
}
