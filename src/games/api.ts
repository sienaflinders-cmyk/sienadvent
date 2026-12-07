// The app's calls for game windows (the rules all live on the Worker).
import { apiFetch } from '../apiFetch';
import type { BoardEntry, PlayView } from '../../shared/game';

export type GuessResult = { view: PlayView | null; error?: string };

export async function loadPlay(day: number): Promise<PlayView> {
  const res = await apiFetch(`/api/game/${day}`);
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as PlayView;
}

export async function sendGuess(day: number, guess: string): Promise<GuessResult> {
  try {
    const res = await apiFetch(`/api/game/${day}/guess`, { method: 'POST', body: JSON.stringify({ guess }) });
    const body = (await res.json()) as PlayView & { error?: string };
    if (res.status === 429) return { view: null, error: 'Slow down a little' };
    return { view: body.rows ? body : null, error: body.error };
  } catch {
    return { view: null, error: 'No connection — try again' };
  }
}

export async function loadBoard(day: number): Promise<BoardEntry[]> {
  const res = await apiFetch(`/api/game/${day}/leaderboard`);
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { entries: BoardEntry[] }).entries;
}
