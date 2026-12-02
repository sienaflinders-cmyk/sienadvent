// KV key layout (one namespace, SIENADVENT):
//   quote:<n>      the quote/joke for day n (plain text)
//   invite:<code>  an invite (slice f)
//   settings       app settings JSON (slice f/g)
import type { Env } from './env';

export const quoteKey = (n: number) => `quote:${n}`;

export async function getQuote(env: Env, n: number): Promise<string> {
  return (await env.SIENADVENT.get(quoteKey(n))) ?? '';
}
