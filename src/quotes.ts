// Where a window's quote comes from.
// Slice d: the local quotes.json. Slice e swaps this for the Worker
// (GET /api/day/:n) so future quotes never reach the phone.
import quotesJson from '../design-handoff/content/quotes.json';

const DAYS = quotesJson.days as Record<string, string>;

export async function fetchQuote(day: number): Promise<string> {
  return DAYS[String(day)] ?? '';
}
