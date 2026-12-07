// Studio's calls to /api/studio/* (the Studio Worker checks the password cookie).
export type Friend = { six: string; name: string; greetingName: string; tester: boolean; disabled: boolean; link: string };
export type StudioState = {
  today: number;
  secondsUntilNextUnlock: number | null;
  quotes: Record<string, string>;
  friends: Friend[];
  testClock: string | null;
};

export type GameRow = { day: number; kind: string; answer: string; quote_best: string; quote_mid: string; quote_consolation: string; updated_at: string };
export type GamePlay = { six: string; name: string; tester: boolean; guesses: number; status: string };
export type GamesState = { games: GameRow[]; plays: Record<string, GamePlay[]> };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch('/api/studio' + path, {
    credentials: 'same-origin',
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw Object.assign(new Error(body.error ?? `Something went wrong (${res.status})`), { status: res.status });
  return body;
}

export const studioApi = {
  login: (password: string) => call<{ ok: true }>('/login', { method: 'POST', body: JSON.stringify({ password }) }),
  logout: () => call<{ ok: true }>('/logout', { method: 'POST' }),
  state: () => call<StudioState>('/state'),
  quote: (n: number) => call<{ quote: string }>(`/quote/${n}`).then((b) => b.quote),
  saveQuote: (n: number, quote: string) => call<{ quote: string }>(`/quote/${n}`, { method: 'PUT', body: JSON.stringify({ quote }) }),
  addFriend: (name: string, greetingName: string) => call<Friend>('/friends', { method: 'POST', body: JSON.stringify({ name, greetingName }) }),
  updateFriend: (six: string, patch: Partial<Pick<Friend, 'disabled' | 'greetingName'>>) => call<Friend>(`/friends/${six}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  games: () => call<GamesState>('/games'),
  saveGame: (n: number, g: Pick<GameRow, 'answer' | 'quote_best' | 'quote_mid' | 'quote_consolation'>) => call<GameRow>(`/games/${n}`, { method: 'PUT', body: JSON.stringify(g) }),
  deleteGame: (n: number) => call<{ ok: true }>(`/games/${n}`, { method: 'DELETE' }),
  resetPlay: (n: number, six: string) => call<{ ok: true }>(`/games/${n}/plays/${six}`, { method: 'DELETE' }),
  setTestClock: (to: string | null) => call<{ testClock: string | null }>('/test-clock', { method: 'PUT', body: JSON.stringify({ to }) }),
};
