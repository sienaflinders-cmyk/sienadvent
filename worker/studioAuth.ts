// Studio lock: one password (a Wrangler secret only Siena knows) and a signed session cookie.
//   STUDIO_PASSWORD     set by Siena: npx wrangler secret put STUDIO_PASSWORD --env studio
//   STUDIO_SESSION_KEY  random key that signs the cookie (also a Wrangler secret)
// If either is missing, or the password is shorter than MIN_PASSWORD, Studio stays locked.
import type { Env } from './env';

export const STUDIO_COOKIE = 'sienadvent_studio';
export const SESSION_DAYS = 30;
export const MIN_PASSWORD = 12;

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function hmac(key: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}

/** Compare two strings without leaking where they differ (via timing). */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function studioConfigured(env: Env): boolean {
  return !!env.STUDIO_SESSION_KEY && (env.STUDIO_PASSWORD?.length ?? 0) >= MIN_PASSWORD;
}

export async function passwordMatches(env: Env, attempt: string): Promise<boolean> {
  if (!studioConfigured(env)) return false;
  // Hash both sides with the session key, so the comparison is always the same length.
  const [a, b] = await Promise.all([hmac(env.STUDIO_SESSION_KEY!, attempt), hmac(env.STUDIO_SESSION_KEY!, env.STUDIO_PASSWORD!)]);
  return sameText(a, b);
}

/** Cookie value "<expires-unix>.<signature>". */
export async function sessionCookie(env: Env, now: Date, secure: boolean): Promise<string> {
  const exp = Math.floor(now.getTime() / 1000) + SESSION_DAYS * 86400;
  const value = `${exp}.${await hmac(env.STUDIO_SESSION_KEY!, `studio:${exp}`)}`;
  return `${STUDIO_COOKIE}=${value}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}

export const clearSessionCookie = (secure: boolean) =>
  `${STUDIO_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;

export async function hasSession(request: Request, env: Env, now: Date): Promise<boolean> {
  if (!studioConfigured(env)) return false;
  const raw = (request.headers.get('Cookie') ?? '').split(';').map((s) => s.trim()).find((s) => s.startsWith(STUDIO_COOKIE + '='));
  const value = raw?.slice(STUDIO_COOKIE.length + 1) ?? '';
  const [expText, sig] = value.split('.');
  const exp = Number(expText);
  if (!sig || !Number.isInteger(exp) || exp * 1000 < now.getTime()) return false;
  return sameText(sig, await hmac(env.STUDIO_SESSION_KEY!, `studio:${exp}`));
}
