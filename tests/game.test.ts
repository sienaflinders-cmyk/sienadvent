import { describe, expect, it } from 'vitest';
import { handle } from '../worker/index';
import type { Env } from '../worker/env';
import { memoryStore, type GameRow } from '../worker/games/store';
import { markGuess, rankBoard, shareText, tierFor } from '../shared/game';

const KAKO = { name: 'Kako', greetingName: 'Kako', created: '2026-12-02' };
const MAYA = { name: 'Maya', greetingName: 'Maya', created: '2026-12-02' };
const SIENA = { name: 'Siena', greetingName: 'Siena', tester: true, created: '2026-12-02' };
const GAME: GameRow = { day: 8, kind: 'word', answer: 'carol', quote_best: 'BEST', quote_mid: 'MID', quote_consolation: 'CONSOLATION', updated_at: '2026-12-07' };

function setup() {
  const store = memoryStore([GAME]);
  const kv: Record<string, string> = {
    'invite:kakaaa': JSON.stringify(KAKO), 'invite:mayaaa': JSON.stringify(MAYA), 'invite:sena22': JSON.stringify(SIENA),
    'quote:8': 'PLAIN', 'quote:7': 'SEVEN',
  };
  const env = {
    SIENADVENT: { get: async (k: string, t?: string) => (kv[k] === undefined ? null : t === 'json' ? JSON.parse(kv[k]) : kv[k]) },
    ASSETS: { fetch: async () => new Response('app') },
    GAMES: store,
  } as unknown as Env;
  const call = async (path: string, who: string, at: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('Cookie', `sienadvent=${who}`);
    const res = await handle(new Request('https://x.test' + path, { ...init, headers }), env, new Date(at));
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
  const guess = (who: string, word: string, at = '2026-12-08T08:00:00Z') =>
    call('/api/game/8/guess', who, at, { method: 'POST', body: JSON.stringify({ guess: word }) });
  return { store, call, guess };
}

describe('marking a guess', () => {
  it('greens, yellows and greys', () => {
    expect(markGuess('coral', 'carol')).toEqual(['g', 'y', 'g', 'y', 'g']);
  });
  it('repeated letters only count as often as they are in the answer', () => {
    expect(markGuess('speed', 'press')).toEqual(['y', 'y', 'g', 'x', 'x']);
    expect(markGuess('geese', 'those')).toEqual(['x', 'x', 'x', 'g', 'g']);
    expect(markGuess('lolly', 'hello')).toEqual(['x', 'y', 'g', 'g', 'x']);
  });
});

describe('tiers and leaderboard', () => {
  it('1–3 best, 4–5 mid, 6 or lost consolation', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => tierFor('won', n))).toEqual(['best', 'best', 'best', 'mid', 'mid', 'consolation']);
    expect(tierFor('lost', 6)).toBe('consolation');
    expect(tierFor('playing', 2)).toBeNull();
  });
  it('fewest guesses first, then earliest finish; non-winners last', () => {
    const r = rankBoard([
      { name: 'a', status: 'won' as const, guesses: 4, finishedAt: '2026-12-08T07:05:00Z' },
      { name: 'b', status: 'lost' as const, guesses: 6, finishedAt: '2026-12-08T07:01:00Z' },
      { name: 'c', status: 'won' as const, guesses: 3, finishedAt: '2026-12-08T09:00:00Z' },
      { name: 'd', status: 'won' as const, guesses: 3, finishedAt: '2026-12-08T08:00:00Z' },
    ]);
    expect(r.map((x) => [x.name, x.rank])).toEqual([['d', 1], ['c', 2], ['a', 3], ['b', null]]);
  });
  it('the share grid has squares but no letters', () => {
    const t = shareText({ day: 8, kind: 'word', length: 5, maxGuesses: 6, status: 'won', rows: [{ word: 'coral', marks: markGuess('coral', 'carol') }, { word: 'carol', marks: markGuess('carol', 'carol') }] });
    expect(t).toBe('Sienadvent · Window 8 · 2/6\n\n🟩🟨🟩🟨🟩\n🟩🟩🟩🟩🟩');
    expect(t).not.toMatch(/carol|coral/i);
  });
});

describe('game API', () => {
  it('nothing about the game is served before 8 Dec 07:00', async () => {
    const { call, guess } = setup();
    expect((await call('/api/game/8', 'kakaaa', '2026-12-08T06:59:59Z')).status).toBe(403);
    expect((await guess('kakaaa', 'coral', '2026-12-08T06:59:59Z')).status).toBe(403);
    expect((await call('/api/game/8/leaderboard', 'kakaaa', '2026-12-08T06:59:59Z')).status).toBe(403);
    expect((await call('/api/day/8', 'kakaaa', '2026-12-08T06:59:59Z')).status).toBe(403);
  });

  it('/api/today lists the game days', async () => {
    const { call } = setup();
    expect((await call('/api/today', 'kakaaa', '2026-12-07T20:00:00Z')).body.games).toEqual([8]);
  });

  it('the window stays shut until finished, and the answer stays secret until then', async () => {
    const { call, guess } = setup();
    const day = await call('/api/day/8', 'kakaaa', '2026-12-08T08:00:00Z');
    expect(day.status).toBe(403);
    expect(day.body.game).toBe('word');
    expect(JSON.stringify(day.body)).not.toMatch(/PLAIN|BEST|MID|CONSOLATION/);
    const g = await guess('kakaaa', 'coral');
    expect(g.status).toBe(200);
    expect(g.body.rows[0].marks).toEqual(['g', 'y', 'g', 'y', 'g']);
    expect(g.body.answer).toBeUndefined();
    expect(JSON.stringify(g.body)).not.toContain('carol');
  });

  it('guesses survive a refresh', async () => {
    const { call, guess } = setup();
    await guess('kakaaa', 'coral');
    await guess('kakaaa', 'robin');
    const again = await call('/api/game/8', 'kakaaa', '2026-12-08T09:00:00Z');
    expect(again.body.rows.map((r: { word: string }) => r.word)).toEqual(['coral', 'robin']);
    expect(again.body.status).toBe('playing');
  });

  it('words outside the list, or not five letters, are refused and not counted', async () => {
    const { guess } = setup();
    expect((await guess('kakaaa', 'qqqqq')).body.error).toBe('Not in the word list');
    expect((await guess('kakaaa', 'cat')).body.error).toBe('Five letters, please');
    expect((await guess('kakaaa', 'coral')).body.rows).toHaveLength(1);
  });

  it('winning in 2 gives the best quote; the answer is shown once finished', async () => {
    const { call, guess } = setup();
    await guess('kakaaa', 'coral');
    const won = await guess('kakaaa', 'CAROL');
    expect(won.body.status).toBe('won');
    expect(won.body.answer).toBe('carol');
    expect(won.body.tier).toBe('best');
    expect((await call('/api/day/8', 'kakaaa', '2026-12-08T10:00:00Z')).body.quote).toBe('BEST');
    expect((await guess('kakaaa', 'robin')).status).toBe(409);
  });

  it('winning in 4 gives the middle quote', async () => {
    const { call, guess } = setup();
    for (const w of ['coral', 'robin', 'snowy']) await guess('kakaaa', w);
    await guess('kakaaa', 'carol');
    expect((await call('/api/day/8', 'kakaaa', '2026-12-08T10:00:00Z')).body.quote).toBe('MID');
  });

  it('six misses ends the game with the consolation quote', async () => {
    const { call, guess } = setup();
    let last;
    for (const w of ['coral', 'robin', 'snowy', 'merry', 'cocoa', 'doors']) last = await guess('kakaaa', w);
    expect(last!.body.status).toBe('lost');
    expect(last!.body.tier).toBe('consolation');
    expect((await call('/api/day/8', 'kakaaa', '2026-12-08T10:00:00Z')).body.quote).toBe('CONSOLATION');
  });

  it('the leaderboard ranks friends and leaves out the tester and unfinished games', async () => {
    const { call, guess } = setup();
    await guess('kakaaa', 'coral', '2026-12-08T07:10:00Z');
    await guess('kakaaa', 'carol', '2026-12-08T07:11:00Z');
    await guess('mayaaa', 'carol', '2026-12-08T07:30:00Z');
    await guess('sena22', 'carol', '2026-12-08T07:01:00Z');
    const b = await call('/api/game/8/leaderboard', 'kakaaa', '2026-12-08T12:00:00Z');
    expect(b.body.entries.map((e: { name: string; rank: number; guesses: number; me: boolean }) => [e.name, e.rank, e.guesses, e.me]))
      .toEqual([['Maya', 1, 1, false], ['Kako', 2, 2, true]]);
  });

  it('a double-sent guess is only counted once', async () => {
    const { store } = setup();
    await store.startPlay({ day: 8, six: 'kakaaa', name: 'Kako', tester: 0, guesses: '[]', status: 'playing', started_at: 'x', finished_at: null });
    expect(await store.savePlay(8, 'kakaaa', 0, ['coral'], 'playing', null)).toBe(true);
    expect(await store.savePlay(8, 'kakaaa', 0, ['coral'], 'playing', null)).toBe(false);
  });

  it('normal days are unchanged', async () => {
    const { call } = setup();
    expect((await call('/api/day/7', 'kakaaa', '2026-12-08T08:00:00Z')).body.quote).toBe('SEVEN');
  });
});

describe('?date= override', () => {
  const pretend = { 'X-Sienadvent-Date': '2026-12-08' };
  it('works for Siena (tester) only', async () => {
    const { call } = setup();
    expect((await call('/api/today', 'sena22', '2026-12-07T20:00:00Z', { headers: pretend })).body.day).toBe(8);
    expect((await call('/api/game/8', 'sena22', '2026-12-07T20:00:00Z', { headers: pretend })).status).toBe(200);
  });
  it('is ignored for friends', async () => {
    const { call } = setup();
    expect((await call('/api/today', 'kakaaa', '2026-12-07T20:00:00Z', { headers: pretend })).body.day).toBe(7);
    expect((await call('/api/game/8', 'kakaaa', '2026-12-07T20:00:00Z', { headers: pretend })).status).toBe(403);
  });
});
