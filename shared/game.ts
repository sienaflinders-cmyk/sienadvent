// Game windows: shapes shared by the Worker and the app, plus the pure rules
// (tiers and leaderboard order) so both sides and the tests agree.

/** A game kind's name. Only 'word' exists so far (guess the five-letter word). */
export type GameKind = 'word';

/** Per letter: g = right letter, right place; y = in the word, wrong place; x = not in the word. */
export type Mark = 'g' | 'y' | 'x';

export type PlayStatus = 'playing' | 'won' | 'lost';

/** Which of the three quotes a finished friend gets. */
export type Tier = 'best' | 'mid' | 'consolation';

/** What a friend's phone sees of their own game. The answer only once finished. */
export type PlayView = {
  day: number;
  kind: GameKind;
  length: number;
  maxGuesses: number;
  rows: { word: string; marks: Mark[] }[];
  status: PlayStatus;
  answer?: string;
  tier?: Tier;
};

export type BoardEntry = { rank: number | null; name: string; guesses: number; status: 'won' | 'lost'; finishedAt: string; me: boolean };

/** 1–3 guesses: best · 4–5: mid · 6 or didn't get it: consolation. */
export function tierFor(status: PlayStatus, guesses: number): Tier | null {
  if (status === 'playing') return null;
  if (status === 'won' && guesses <= 3) return 'best';
  if (status === 'won' && guesses <= 5) return 'mid';
  return 'consolation';
}

/** Winners by fewest guesses, then earliest finish; then those who didn't get it, by finish. */
export function rankBoard<T extends { status: PlayStatus; guesses: number; finishedAt: string }>(plays: T[]): (T & { rank: number | null })[] {
  const won = plays.filter((p) => p.status === 'won').sort((a, b) => a.guesses - b.guesses || a.finishedAt.localeCompare(b.finishedAt));
  const lost = plays.filter((p) => p.status === 'lost').sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  return [...won.map((p, i) => ({ ...p, rank: i + 1 })), ...lost.map((p) => ({ ...p, rank: null }))];
}

/** Colours for a guess, Wordle-style, handling repeated letters properly. */
export function markGuess(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array(guess.length).fill('x');
  const left: Record<string, number> = {};
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'g';
    else left[answer[i]] = (left[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'g') continue;
    if ((left[guess[i]] ?? 0) > 0) { marks[i] = 'y'; left[guess[i]]--; }
  }
  return marks;
}

/** The emoji grid friends can share: no letters, no link. */
export function shareText(view: PlayView): string {
  const score = view.status === 'won' ? `${view.rows.length}/${view.maxGuesses}` : `X/${view.maxGuesses}`;
  const sq: Record<Mark, string> = { g: '🟩', y: '🟨', x: '⬜' };
  return [`Sienadvent · Window ${view.day} · ${score}`, '', ...view.rows.map((r) => r.marks.map((m) => sq[m]).join(''))].join('\n');
}
