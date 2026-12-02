// Invites: one per friend. The code a friend sees is "<name>-<6 chars>", e.g. "kako-x7k2pq".
// The 6 characters are the real secret; KV stores the invite under them:
//   invite:<six> -> { name, greetingName, tester, disabled, created }
import type { Env } from './env';

export type Invite = { name: string; greetingName: string; tester?: boolean; disabled?: boolean; created: string };

/** Letters and digits that can't be confused when typed (no 0/o, 1/l/i). */
export const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const SIX = /^[a-hj-km-np-z2-9]{6}$/;

export const inviteKey = (six: string) => `invite:${six}`;

/** "Zoë Ann" -> "zoeann" */
export function slug(name: string): string {
  return name.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase() || 'friend';
}

export function randomSix(): string {
  let out = '';
  while (out.length < 6) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < 248) out += ALPHABET[b % ALPHABET.length]; // 248 = 8 x 31, keeps every letter equally likely
  }
  return out;
}

export const fullCode = (inv: Invite, six: string) => `${slug(inv.name)}-${six}`;

/** Accepts "kako-x7k2pq", "X7K2PQ" or " x7k2pq " and returns "x7k2pq", or null. */
export function sixFrom(input: string): string | null {
  const s = input.trim().toLowerCase();
  const six = s.includes('-') ? s.slice(s.lastIndexOf('-') + 1) : s;
  return SIX.test(six) ? six : null;
}

export async function getInvite(env: Env, six: string): Promise<Invite | null> {
  const raw = await env.SIENADVENT.get(inviteKey(six));
  if (!raw) return null;
  const inv = JSON.parse(raw) as Invite;
  return inv.disabled ? null : inv;
}

// ---- Cookie ----
export const COOKIE = 'sienadvent';
const MAX_AGE = 400 * 24 * 3600; // the longest browsers allow

export function cookieHeader(six: string, secure: boolean): string {
  return `${COOKIE}=${six}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function readCookie(request: Request): string | null {
  const header = request.headers.get('Cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, v] = part.trim().split('=');
    if (k === COOKIE && v && SIX.test(v)) return v;
  }
  return null;
}
