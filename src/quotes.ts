import { apiFetch } from './apiFetch';
// Quotes come from the Worker, one day at a time, only once that window is open.
// Future quotes never reach the phone.
export async function fetchQuote(day: number): Promise<string> {
  const res = await apiFetch(`/api/day/${day}`);
  if (!res.ok) throw new Error(`Window ${day}: ${res.status}`);
  const body = (await res.json()) as { quote?: string };
  return body.quote ?? '';
}
